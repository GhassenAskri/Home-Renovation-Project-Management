import { beforeEach, describe, expect, it } from "vitest";
import { openDatabase, type Db } from "@/db/client";
import { documents } from "@/db/schema";
import { contractorSchema, expenseSchema, interventionSchema } from "@/lib/validation";
import { deleteContractor, getContractor, listContractors, saveContractor } from "@/server/contractors";
import { fillMonths, getDashboard } from "@/server/dashboard";
import {
  deleteExpense,
  findLikelyDuplicate,
  getExpenseTotals,
  listExpenses,
  saveExpense,
} from "@/server/expenses";
import { deleteIntervention, getIntervention, saveIntervention } from "@/server/interventions";
import { saveProject } from "@/server/project";

const NOW = "2026-03-10T12:00";
let db: Db;
beforeEach(() => {
  db = openDatabase(":memory:");
});

const expense = (over: Record<string, string> = {}) =>
  expenseSchema.parse({
    title: "Facture",
    amount: "100",
    date: "2026-03-01",
    category: "plumbing",
    status: "paid",
    ...over,
  });
const intervention = (over: Record<string, string> = {}) =>
  interventionSchema.parse({
    title: "Pose",
    startsAt: "2026-03-20T08:00",
    endsAt: "2026-03-20T17:00",
    status: "planned",
    ...over,
  });
const contractor = (name: string) => saveContractor(db, contractorSchema.parse({ name }));

describe("validation", () => {
  it("requires the paid part to be below the total for a partial payment", () => {
    const parse = (paid?: string) =>
      expenseSchema.safeParse({ ...{ title: "a", amount: "100", date: "2026-03-01", category: "other", status: "partial" }, paid });
    expect(parse("40").data?.paidCents).toBe(4000);
    for (const bad of [undefined, "0", "100", "150"]) expect(parse(bad).success).toBe(false);
  });

  it("refuses an intervention that ends before it starts", () => {
    expect(() => intervention({ endsAt: "2026-03-20T07:00" })).toThrow();
  });
});

describe("totals", () => {
  it("counts only what is paid, and stays right after add, edit and delete", () => {
    saveProject(db, { name: "Maison", initialBudgetCents: 100_000 });
    saveExpense(db, expense({ amount: "0,10" }));
    saveExpense(db, expense({ amount: "0,20" }));
    const partial = saveExpense(db, expense({ amount: "500", status: "partial", paid: "200" }));
    saveExpense(db, expense({ amount: "300", status: "unpaid" }));

    expect(getExpenseTotals(db)).toEqual({ amountCents: 80030, paidCents: 20030, dueCents: 60000, count: 4 });
    expect(getDashboard(db, NOW).remainingCents).toBe(79970);

    saveExpense(db, expense({ amount: "500" }), partial);
    expect(getDashboard(db, NOW).totals.paidCents).toBe(50030);
    deleteExpense(db, partial);
    expect(getDashboard(db, NOW).totals.paidCents).toBe(30);
  });

  it("counts an expense once whatever it is linked to", () => {
    const c = contractor("Durand");
    const i = saveIntervention(db, intervention({ contractorId: String(c), actualCostCents: "900" }));
    saveIntervention(db, intervention({ contractorId: String(c) }));
    const links = { contractorId: String(c), interventionId: String(i) };
    const e = saveExpense(db, expense(links));
    saveExpense(db, expense({ ...links, amount: "50" }));
    db.insert(documents)
      .values(["a", "b"].map((storedName) => ({
        kind: "invoice" as const, fileName: "f.pdf", storedName, mimeType: "application/pdf", sizeBytes: 1, expenseId: e,
      })))
      .run();

    expect(listExpenses(db)).toHaveLength(2);
    const dashboard = getDashboard(db, NOW);
    expect(dashboard.totals.paidCents).toBe(15000);
    expect(dashboard.byCategory).toEqual([{ category: "plumbing", paidCents: 15000 }]);
    expect(dashboard.byMonth).toEqual([{ month: "2026-03", paidCents: 15000 }]);
    expect(listContractors(db)[0]).toMatchObject({ totalCents: 15000, interventionCount: 2 });
    expect(deleteExpense(db, e).sort()).toEqual(["a", "b"]);
  });

  it("spots a likely duplicate but not the expense itself", () => {
    const id = saveExpense(db, expense());
    expect(findLikelyDuplicate(db, expense({ title: "FACTURE" }))).toBeDefined();
    expect(findLikelyDuplicate(db, expense(), id)).toBeUndefined();
    expect(findLikelyDuplicate(db, expense({ amount: "101" }))).toBeUndefined();
  });
});

describe("filters", () => {
  it("applies the same filters to the list and its total", () => {
    saveExpense(db, expense({ category: "roofing", date: "2026-01-31" }));
    saveExpense(db, expense({ category: "roofing", date: "2026-02-01", amount: "70" }));
    saveExpense(db, expense({ category: "other", date: "2026-02-01" }));
    const filters = { category: "roofing", from: "2026-02-01", to: "2026-02-28" } as const;
    expect(listExpenses(db, filters)).toHaveLength(1);
    expect(getExpenseTotals(db, filters).amountCents).toBe(7000);
  });
});

describe("links", () => {
  it("creates a contractor from the expense form, once", () => {
    saveExpense(db, expense({ newContractorName: "Élec Plus" }));
    saveExpense(db, expense({ newContractorName: "élec plus" }));
    expect(listContractors(db)).toHaveLength(1);
  });

  it("gives an expense the contractor of its intervention when none is chosen", () => {
    const c = contractor("Durand");
    const i = saveIntervention(db, intervention({ contractorId: String(c) }));
    saveExpense(db, expense({ interventionId: String(i) }));
    expect(getContractor(db, c)?.expenses).toHaveLength(1);
  });

  it("keeps expenses when their contractor or intervention is deleted", () => {
    const c = contractor("Durand");
    const i = saveIntervention(db, intervention({ contractorId: String(c) }));
    saveExpense(db, expense({ interventionId: String(i) }));
    deleteIntervention(db, i);
    deleteContractor(db, c);
    expect(getExpenseTotals(db).paidCents).toBe(10000);
    expect(listExpenses(db)[0]!.expense).toMatchObject({ contractorId: null, interventionId: null });
  });

  it("uses linked expenses as the actual cost until one is typed", () => {
    const i = saveIntervention(db, intervention({ estimatedCostCents: "500" }));
    expect(getIntervention(db, i)?.actualCostCents).toBeNull();
    saveExpense(db, expense({ interventionId: String(i) }));
    expect(getIntervention(db, i)?.actualCostCents).toBe(10000);
    saveIntervention(db, intervention({ estimatedCostCents: "500", actualCostCents: "480" }), i);
    expect(getIntervention(db, i)).toMatchObject({ actualCostCents: 48000, linkedTotalCents: 10000 });
  });
});

it("separates upcoming interventions from those whose date has passed", () => {
  saveIntervention(db, intervention());
  saveIntervention(db, intervention({ startsAt: "2026-03-01T08:00", endsAt: "2026-03-01T09:00" }));
  saveIntervention(db, intervention({ status: "cancelled" }));
  const d = getDashboard(db, NOW);
  expect([d.upcomingCount, d.overdue.length, d.statusCounts.planned]).toEqual([1, 1, 2]);
});

it("fills empty months across a year change", () => {
  const filled = fillMonths([{ month: "2025-11", paidCents: 1 }, { month: "2026-02", paidCents: 2 }]);
  expect(filled.map((m) => m.month)).toEqual(["2025-11", "2025-12", "2026-01", "2026-02"]);
});
