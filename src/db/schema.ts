import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import {
  DOCUMENT_KINDS,
  EXPENSE_CATEGORIES,
  INTERVENTION_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from "@/lib/constants";

const id = () => integer("id").primaryKey({ autoIncrement: true });
const createdAt = () =>
  text("created_at").notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`);

/** A single row (id = 1): the house being renovated. */
export const project = sqliteTable(
  "project",
  {
    id: integer("id").primaryKey(),
    name: text("name").notNull(),
    initialBudgetCents: integer("initial_budget_cents"),
  },
  (t) => [
    check("project_single_row", sql`${t.id} = 1`),
    check("project_budget_positive", sql`${t.initialBudgetCents} > 0`),
  ],
);

export const contractors = sqliteTable("contractors", {
  id: id(),
  name: text("name").notNull(),
  trade: text("trade"),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  notes: text("notes"),
  createdAt: createdAt(),
});

export const interventions = sqliteTable(
  "interventions",
  {
    id: id(),
    title: text("title").notNull(),
    description: text("description"),
    contractorId: integer("contractor_id").references(() => contractors.id, {
      onDelete: "set null",
    }),
    startsAt: text("starts_at").notNull(),
    endsAt: text("ends_at").notNull(),
    status: text("status", { enum: INTERVENTION_STATUSES }).notNull().default("planned"),
    estimatedCostCents: integer("estimated_cost_cents"),
    /** Typed by hand; when null, the total of linked expenses is shown instead. Never added to totals. */
    actualCostCents: integer("actual_cost_cents"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [
    index("interventions_starts_at").on(t.startsAt),
    index("interventions_contractor").on(t.contractorId),
    check("interventions_order", sql`${t.endsAt} > ${t.startsAt}`),
  ],
);

export const expenses = sqliteTable(
  "expenses",
  {
    id: id(),
    title: text("title").notNull(),
    amountCents: integer("amount_cents").notNull(),
    /** Part already paid. Always equals the amount when paid, and 0 when unpaid. */
    paidCents: integer("paid_cents").notNull(),
    date: text("date").notNull(),
    category: text("category", { enum: EXPENSE_CATEGORIES }).notNull(),
    status: text("status", { enum: PAYMENT_STATUSES }).notNull(),
    paymentMethod: text("payment_method", { enum: PAYMENT_METHODS }),
    contractorId: integer("contractor_id").references(() => contractors.id, {
      onDelete: "set null",
    }),
    interventionId: integer("intervention_id").references(() => interventions.id, {
      onDelete: "set null",
    }),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [
    index("expenses_date").on(t.date),
    index("expenses_contractor").on(t.contractorId),
    index("expenses_intervention").on(t.interventionId),
    check("expenses_amount_positive", sql`${t.amountCents} > 0`),
    check(
      "expenses_paid_matches_status",
      sql`(${t.status} = 'paid' and ${t.paidCents} = ${t.amountCents})
        or (${t.status} = 'unpaid' and ${t.paidCents} = 0)
        or (${t.status} = 'partial' and ${t.paidCents} > 0 and ${t.paidCents} < ${t.amountCents})`,
    ),
  ],
);

/** Uploaded files. Already linkable to all three entities, for the future Documents section. */
export const documents = sqliteTable(
  "documents",
  {
    id: id(),
    kind: text("kind", { enum: DOCUMENT_KINDS }).notNull(),
    fileName: text("file_name").notNull(),
    storedName: text("stored_name").notNull().unique(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    expenseId: integer("expense_id").references(() => expenses.id, { onDelete: "set null" }),
    contractorId: integer("contractor_id").references(() => contractors.id, {
      onDelete: "set null",
    }),
    interventionId: integer("intervention_id").references(() => interventions.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
  },
  (t) => [index("documents_expense").on(t.expenseId)],
);

export type Project = typeof project.$inferSelect;
export type Contractor = typeof contractors.$inferSelect;
export type Intervention = typeof interventions.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type Document = typeof documents.$inferSelect;
