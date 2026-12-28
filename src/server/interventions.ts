import { and, asc, count, eq, gte, inArray, lt, sum } from "drizzle-orm";
import type { Db } from "@/db/client";
import { contractors, expenses, interventions } from "@/db/schema";
import { INTERVENTION_STATUSES, type InterventionStatus } from "@/lib/constants";
import type { InterventionInput } from "@/lib/validation";
import { resolveContractor } from "./contractors";
import { NotFoundError } from "./errors";
import { listExpenses } from "./expenses";

const withContractor = (db: Db) =>
  db
    .select({ intervention: interventions, contractorName: contractors.name })
    .from(interventions)
    .leftJoin(contractors, eq(contractors.id, interventions.contractorId))
    .$dynamic();

export const listInterventions = (db: Db) =>
  withContractor(db).orderBy(asc(interventions.startsAt)).all();
export type InterventionRow = ReturnType<typeof listInterventions>[number];

/** Planned interventions that are not over yet, soonest first. */
export const listUpcoming = (db: Db, now: string) =>
  withContractor(db)
    .where(and(eq(interventions.status, "planned"), gte(interventions.endsAt, now)))
    .orderBy(asc(interventions.startsAt))
    .all();

/** Still marked planned or in progress although their end date has passed. */
export const listOverdue = (db: Db, now: string) =>
  withContractor(db)
    .where(
      and(inArray(interventions.status, ["planned", "in_progress"]), lt(interventions.endsAt, now)),
    )
    .orderBy(asc(interventions.startsAt))
    .all();

export function countByStatus(db: Db): Record<InterventionStatus, number> {
  const rows = db
    .select({ status: interventions.status, n: count() })
    .from(interventions)
    .groupBy(interventions.status)
    .all();
  return Object.fromEntries(
    INTERVENTION_STATUSES.map((s) => [s, rows.find((r) => r.status === s)?.n ?? 0]),
  ) as Record<InterventionStatus, number>;
}

export function getIntervention(db: Db, id: number) {
  const row = withContractor(db).where(eq(interventions.id, id)).get();
  if (!row) return null;
  const linked = db
    .select({ total: sum(expenses.amountCents).mapWith(Number) })
    .from(expenses)
    .where(eq(expenses.interventionId, id))
    .get();
  const linkedTotalCents = linked?.total ?? null;
  return {
    ...row,
    expenses: listExpenses(db, { interventionId: id }),
    linkedTotalCents,
    /** What the person typed, otherwise the total of the linked expenses. */
    actualCostCents: row.intervention.actualCostCents ?? linkedTotalCents,
  };
}

export function saveIntervention(db: Db, input: InterventionInput, id?: number): number {
  return db.transaction((tx) => {
    const { newContractorName, ...values } = input;
    values.contractorId = resolveContractor(tx, input.contractorId, newContractorName);
    if (id === undefined) {
      return tx.insert(interventions).values(values).returning({ id: interventions.id }).get().id;
    }
    const { changes } = tx.update(interventions).set(values).where(eq(interventions.id, id)).run();
    if (changes === 0) throw new NotFoundError();
    return id;
  });
}

export function updateIntervention(
  db: Db,
  id: number,
  values: { startsAt: string; endsAt: string } | { status: InterventionStatus },
) {
  const { changes } = db.update(interventions).set(values).where(eq(interventions.id, id)).run();
  if (changes === 0) throw new NotFoundError();
}

/** Linked expenses are kept: the money was spent anyway. */
export function deleteIntervention(db: Db, id: number) {
  const { changes } = db.delete(interventions).where(eq(interventions.id, id)).run();
  if (changes === 0) throw new NotFoundError();
}
