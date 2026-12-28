import { asc, count, desc, eq, sql, sum } from "drizzle-orm";
import type { Db } from "@/db/client";
import { contractors, expenses, interventions } from "@/db/schema";
import type { ContractorInput } from "@/lib/validation";
import { NotFoundError } from "./errors";
import { listExpenses } from "./expenses";

/** The handle received inside db.transaction(). */
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export function listContractors(db: Db) {
  const money = db
    .select({
      contractorId: expenses.contractorId,
      total: sum(expenses.amountCents).mapWith(Number).as("total"),
      paid: sum(expenses.paidCents).mapWith(Number).as("paid"),
    })
    .from(expenses)
    .groupBy(expenses.contractorId)
    .as("money");
  const visits = db
    .select({ contractorId: interventions.contractorId, visits: count().as("visits") })
    .from(interventions)
    .groupBy(interventions.contractorId)
    .as("visits_by_contractor");

  // Aggregated separately before joining: joining both lists directly would multiply amounts.
  return db
    .select({
      contractor: contractors,
      totalCents: sql<number>`coalesce(${money.total}, 0)`,
      paidCents: sql<number>`coalesce(${money.paid}, 0)`,
      interventionCount: sql<number>`coalesce(${visits.visits}, 0)`,
    })
    .from(contractors)
    .leftJoin(money, eq(money.contractorId, contractors.id))
    .leftJoin(visits, eq(visits.contractorId, contractors.id))
    .orderBy(asc(sql`lower(${contractors.name})`))
    .all();
}

export function getContractor(db: Db, id: number) {
  const contractor = db.select().from(contractors).where(eq(contractors.id, id)).get();
  if (!contractor) return null;
  return {
    contractor,
    expenses: listExpenses(db, { contractorId: id }),
    interventions: db
      .select()
      .from(interventions)
      .where(eq(interventions.contractorId, id))
      .orderBy(desc(interventions.startsAt))
      .all(),
  };
}

export function saveContractor(db: Db, input: ContractorInput, id?: number): number {
  if (id === undefined) {
    return db.insert(contractors).values(input).returning({ id: contractors.id }).get().id;
  }
  const { changes } = db.update(contractors).set(input).where(eq(contractors.id, id)).run();
  if (changes === 0) throw new NotFoundError();
  return id;
}

/** Expenses and interventions are kept; they only lose the link. */
export function deleteContractor(db: Db, id: number) {
  const { changes } = db.delete(contractors).where(eq(contractors.id, id)).run();
  if (changes === 0) throw new NotFoundError();
}

/** Lets a form create a contractor by name alone, reusing one that already has that name. */
export function resolveContractor(tx: Tx, id: number | null, newName: string | null) {
  if (!newName) return id;
  const wanted = newName.toLocaleLowerCase("fr");
  const existing = tx
    .select({ id: contractors.id, name: contractors.name })
    .from(contractors)
    .all()
    .find((c) => c.name.toLocaleLowerCase("fr") === wanted);
  return (
    existing?.id ??
    tx.insert(contractors).values({ name: newName }).returning({ id: contractors.id }).get().id
  );
}
