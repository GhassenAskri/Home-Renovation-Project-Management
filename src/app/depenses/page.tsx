import type { Metadata } from "next";
import Link from "next/link";
import { AddButton } from "@/components/composer";
import { ExpenseFilters } from "@/components/expense-filters";
import { ExpenseTable } from "@/components/expense-table";
import { EmptyState, PageHeader, Panel } from "@/components/ui";
import { getDb } from "@/db/client";
import { CATEGORY_LABELS, EXPENSE_CATEGORIES, PAYMENT_STATUSES } from "@/lib/constants";
import { isIsoDate } from "@/lib/dates";
import { formatEuros } from "@/lib/money";
import { EXPENSE_SORTS, getExpenseTotals, listExpenses, type ExpenseSort } from "@/server/expenses";

export const metadata: Metadata = { title: "Dépenses" };

type Params = Record<string, string | string[] | undefined>;

const oneOf = <T extends string>(options: readonly T[], value: unknown) =>
  options.find((o) => o === value);
const date = (value: unknown) =>
  typeof value === "string" && isIsoDate(value) ? value : undefined;

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const filters = {
    category: oneOf(EXPENSE_CATEGORIES, params.categorie),
    status: oneOf(PAYMENT_STATUSES, params.statut),
    from: date(params.du),
    to: date(params.au),
  };
  const sort = oneOf(EXPENSE_SORTS, params.tri) ?? "date";
  const direction = params.ordre === "asc" ? "asc" : "desc";
  const grouped = params.vue === "categorie";

  const db = getDb();
  const rows = listExpenses(db, { ...filters, sort, direction });
  const totals = getExpenseTotals(db, filters);
  const filtered = Object.values(filters).some(Boolean);

  const href = (changes: Record<string, string>) => {
    const current = Object.entries(params).filter((e): e is [string, string] => typeof e[1] === "string");
    return `/depenses?${new URLSearchParams({ ...Object.fromEntries(current), ...changes })}`;
  };
  const hrefs = Object.fromEntries(
    EXPENSE_SORTS.map((s) => {
      // First click: newest and largest first, but A to Z for text.
      const first = s === "date" || s === "amount" ? "desc" : "asc";
      const next = s === sort ? (direction === "asc" ? "desc" : "asc") : first;
      return [s, href({ tri: s, ordre: next })];
    }),
  ) as Record<ExpenseSort, string>;

  const groups = EXPENSE_CATEGORIES.map((c) => {
    const own = rows.filter((r) => r.expense.category === c);
    return {
      title: CATEGORY_LABELS[c],
      totalCents: own.reduce((sum, r) => sum + r.expense.amountCents, 0),
      rows: own,
    };
  }).filter((g) => g.rows.length > 0);

  return (
    <>
      <PageHeader title="Dépenses">
        <AddButton target={{ kind: "expense" }} />
      </PageHeader>
      <div className="space-y-4">
        <Panel><ExpenseFilters /></Panel>
        <Panel>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
            <dl className="flex flex-wrap gap-x-8 gap-y-3">
              <Total label={filtered ? `Total filtré (${totals.count})` : `Total (${totals.count})`} cents={totals.amountCents} />
              <Total label="Payé" cents={totals.paidCents} />
              <Total label="Reste à payer" cents={totals.dueCents} />
            </dl>
            <nav aria-label="Présentation" className="flex rounded-lg border border-line p-0.5 text-sm font-medium">
              {[["liste", "Liste"], ["categorie", "Par catégorie"]].map(([value, label]) => (
                <Link
                  key={value}
                  href={href({ vue: value! })}
                  scroll={false}
                  aria-current={grouped === (value === "categorie") ? "true" : undefined}
                  className="grid h-10 place-items-center rounded-md px-3 text-muted hover:text-ink aria-[current=true]:bg-work aria-[current=true]:text-white sm:h-8"
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>
          {rows.length > 0 ? (
            <ExpenseTable
              rows={rows}
              groups={grouped ? groups : undefined}
              sorting={{ by: sort, direction, hrefs }}
            />
          ) : filtered ? (
            <EmptyState>Aucune dépense ne correspond à ces filtres.</EmptyState>
          ) : (
            <EmptyState action={<AddButton target={{ kind: "expense" }} />}>
              Ajoutez votre première dépense. L’intitulé, le montant et la catégorie suffisent.
            </EmptyState>
          )}
        </Panel>
      </div>
    </>
  );
}

function Total({ label, cents }: { label: string; cents: number }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-display text-xl font-semibold">{formatEuros(cents)}</dd>
    </div>
  );
}
