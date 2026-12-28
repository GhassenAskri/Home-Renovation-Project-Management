import type { Db } from "@/db/client";
import { getExpenseTotals, getPaidByMonth, getTotalsByCategory, listExpenses } from "./expenses";
import { countByStatus, listOverdue, listUpcoming } from "./interventions";
import { getProject } from "./project";

/** Everything is computed from the database on each request; no total is stored. */
export function getDashboard(db: Db, now: string) {
  const project = getProject(db);
  const totals = getExpenseTotals(db);
  const upcoming = listUpcoming(db, now);
  return {
    project,
    totals,
    remainingCents:
      project.initialBudgetCents === null ? null : project.initialBudgetCents - totals.paidCents,
    statusCounts: countByStatus(db),
    upcomingCount: upcoming.length,
    upcoming: upcoming.slice(0, 5),
    overdue: listOverdue(db, now),
    recentExpenses: listExpenses(db, { limit: 6 }),
    byMonth: fillMonths(getPaidByMonth(db)),
    byCategory: getTotalsByCategory(db),
  };
}

/** Adds the empty months in between, so that the time axis stays regular. */
export function fillMonths(rows: { month: string; paidCents: number }[]) {
  const first = rows[0];
  const last = rows.at(-1);
  if (!first || !last) return [];
  const byMonth = new Map(rows.map((r) => [r.month, r.paidCents]));
  const result: { month: string; paidCents: number }[] = [];
  let [year, month] = first.month.split("-").map(Number) as [number, number];
  for (let key = first.month; key <= last.month; ) {
    result.push({ month: key, paidCents: byMonth.get(key) ?? 0 });
    month += 1;
    if (month > 12) [year, month] = [year + 1, 1];
    key = `${year}-${String(month).padStart(2, "0")}`;
  }
  return result;
}
