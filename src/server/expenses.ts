import { and, asc, count, desc, eq, gte, inArray, lte, ne, or, sql, sum, type SQL } from "drizzle-orm";
import type { Db } from "@/db/client";
import { contractors, documents, expenses, interventions, type Document } from "@/db/schema";
import type { ExpenseCategory, PaymentStatus } from "@/lib/constants";
import type { ExpenseInput } from "@/lib/validation";
import { resolveContractor } from "./contractors";
import { recordDocuments, type StoredFile } from "./documents";
import { NotFoundError, UserError } from "./errors";

export const EXPENSE_SORTS = ["date", "title", "category", "contractor", "status", "amount"] as const;
export type ExpenseSort = (typeof EXPENSE_SORTS)[number];

export type ExpenseFilters = {
  category?: ExpenseCategory;
  status?: PaymentStatus;
  from?: string;
  to?: string;
  contractorId?: number;
  interventionId?: number;
  sort?: ExpenseSort;
  direction?: "asc" | "desc";
  limit?: number;
};

function where(f: ExpenseFilters): SQL | undefined {
  return and(
    f.category && eq(expenses.category, f.category),
    f.status && eq(expenses.status, f.status),
    f.from ? gte(expenses.date, f.from) : undefined,
    f.to ? lte(expenses.date, f.to) : undefined,
    f.contractorId ? eq(expenses.contractorId, f.contractorId) : undefined,
    f.interventionId ? eq(expenses.interventionId, f.interventionId) : undefined,
  );
}

const sortColumns = {
  date: expenses.date,
  title: sql`lower(${expenses.title})`,
  category: expenses.category,
  contractor: sql`lower(${contractors.name})`,
  status: expenses.status,
  amount: expenses.amountCents,
} satisfies Record<ExpenseSort, unknown>;

export function listExpenses(db: Db, filters: ExpenseFilters = {}) {
  const direction = filters.direction === "asc" ? asc : desc;
  const rows = db
    .select({
      expense: expenses,
      contractorName: contractors.name,
      interventionTitle: interventions.title,
    })
    .from(expenses)
    .leftJoin(contractors, eq(contractors.id, expenses.contractorId))
    .leftJoin(interventions, eq(interventions.id, expenses.interventionId))
    .where(where(filters))
    .orderBy(direction(sortColumns[filters.sort ?? "date"]), desc(expenses.date), desc(expenses.id))
    .limit(filters.limit ?? -1)
    .all();

  // Files are read apart: joining them would repeat an expense once per file.
  const files = new Map<number, Document[]>();
  if (rows.length > 0) {
    const ids = rows.map((r) => r.expense.id);
    for (const doc of db.select().from(documents).where(inArray(documents.expenseId, ids)).all()) {
      files.set(doc.expenseId!, [...(files.get(doc.expenseId!) ?? []), doc]);
    }
  }
  return rows.map((r) => ({ ...r, files: files.get(r.expense.id) ?? [] }));
}
export type ExpenseRow = ReturnType<typeof listExpenses>[number];

/**
 * The only source of spending figures in the application. Each expense is one row of one table,
 * so it is counted once, whatever contractor, intervention or files it is linked to.
 */
export function getExpenseTotals(db: Db, filters: ExpenseFilters = {}) {
  const row = db
    .select({
      amount: sum(expenses.amountCents).mapWith(Number),
      paid: sum(expenses.paidCents).mapWith(Number),
      count: count(),
    })
    .from(expenses)
    .where(where(filters))
    .get()!;
  const amountCents = row.amount ?? 0;
  const paidCents = row.paid ?? 0;
  return { amountCents, paidCents, dueCents: amountCents - paidCents, count: row.count };
}

export function getTotalsByCategory(db: Db) {
  return db
    .select({
      category: expenses.category,
      paidCents: sum(expenses.paidCents).mapWith(Number),
    })
    .from(expenses)
    .groupBy(expenses.category)
    .having(sql`sum(${expenses.paidCents}) > 0`)
    .orderBy(desc(sum(expenses.paidCents)))
    .all();
}

/** Paid amounts per month, "YYYY-MM". Months without spending are absent. */
export function getPaidByMonth(db: Db) {
  const month = sql<string>`substr(${expenses.date}, 1, 7)`;
  return db
    .select({ month, paidCents: sum(expenses.paidCents).mapWith(Number) })
    .from(expenses)
    .groupBy(month)
    .having(sql`sum(${expenses.paidCents}) > 0`)
    .orderBy(asc(month))
    .all();
}

/** An expense that looks like the same one: same day, same amount, same title or contractor. */
export function findLikelyDuplicate(db: Db, input: ExpenseInput, excludeId?: number) {
  return db
    .select({ title: expenses.title, date: expenses.date, amountCents: expenses.amountCents })
    .from(expenses)
    .where(
      and(
        eq(expenses.date, input.date),
        eq(expenses.amountCents, input.amountCents),
        or(
          eq(sql`lower(${expenses.title})`, input.title.toLowerCase()),
          input.contractorId ? eq(expenses.contractorId, input.contractorId) : undefined,
        ),
        excludeId ? ne(expenses.id, excludeId) : undefined,
      ),
    )
    .get();
}

/** Saves the expense and its new invoices together: either both are recorded or neither is. */
export function saveExpense(db: Db, input: ExpenseInput, id?: number, files: StoredFile[] = []) {
  return db.transaction((tx) => {
    const { newContractorName, ...values } = input;
    values.contractorId = resolveContractor(tx, input.contractorId, newContractorName);

    if (values.interventionId) {
      const intervention = tx
        .select({ contractorId: interventions.contractorId })
        .from(interventions)
        .where(eq(interventions.id, values.interventionId))
        .get();
      if (!intervention) throw new UserError("Cette intervention n’existe plus.");
      values.contractorId ??= intervention.contractorId;
    }

    let expenseId = id;
    if (expenseId === undefined) {
      expenseId = tx.insert(expenses).values(values).returning({ id: expenses.id }).get().id;
    } else {
      const { changes } = tx.update(expenses).set(values).where(eq(expenses.id, expenseId)).run();
      if (changes === 0) throw new NotFoundError();
    }
    recordDocuments(tx, files, "invoice", { expenseId });
    return expenseId;
  });
}

/** Deletes the expense and its attached files. Returns the stored names to remove from disk. */
export function deleteExpense(db: Db, id: number): string[] {
  return db.transaction((tx) => {
    const files = tx
      .delete(documents)
      .where(eq(documents.expenseId, id))
      .returning({ storedName: documents.storedName })
      .all();
    const { changes } = tx.delete(expenses).where(eq(expenses.id, id)).run();
    if (changes === 0) throw new NotFoundError();
    return files.map((f) => f.storedName);
  });
}
