import { CalendarClock, CircleCheck, Hammer, TriangleAlert, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { BudgetTape } from "@/components/budget-tape";
import { CategoryBars, MonthlyChart } from "@/components/charts";
import { AddButton, OpenButton } from "@/components/composer";
import { ExpenseTable } from "@/components/expense-table";
import { InterventionList } from "@/components/intervention-list";
import { EmptyState, PageHeader, Panel } from "@/components/ui";
import { getDb } from "@/db/client";
import { nowLocal } from "@/lib/dates";
import { formatEuros } from "@/lib/money";
import { getDashboard } from "@/server/dashboard";

const more = "text-sm font-medium text-work hover:underline";

export default function DashboardPage() {
  const d = getDashboard(getDb(), nowLocal());
  const { initialBudgetCents } = d.project;
  const over = d.remainingCents !== null && d.remainingCents < 0;

  return (
    <>
      <PageHeader title="Tableau de bord">
        <OpenButton target={{ kind: "project" }} variant={initialBudgetCents === null ? "primary" : "secondary"}>
          {initialBudgetCents === null ? "Définir le budget" : "Modifier le budget"}
        </OpenButton>
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-3">
          <dl className="mb-6 grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4">
            <Figure label="Total dépensé" cents={d.totals.paidCents} />
            <Figure label={over ? "Dépassement du budget" : "Budget restant"} cents={d.remainingCents === null ? null : Math.abs(d.remainingCents)} tone={over ? "text-bad" : ""} />
            <Figure label="Reste à payer" cents={d.totals.dueCents} />
            <Figure label="Budget initial" cents={initialBudgetCents} />
          </dl>
          {initialBudgetCents === null ? (
            <EmptyState>
              Indiquez le budget initial estimé pour suivre ce qu’il vous reste. Vous pourrez le modifier à tout moment.
            </EmptyState>
          ) : (
            <BudgetTape budgetCents={initialBudgetCents} paidCents={d.totals.paidCents} dueCents={d.totals.dueCents} />
          )}
        </Panel>

        <dl className="grid grid-cols-3 gap-3 sm:gap-4 xl:col-span-3">
          <Count icon={Hammer} label="En cours" value={d.statusCounts.in_progress} />
          <Count icon={CalendarClock} label="À venir" value={d.upcomingCount} />
          <Count icon={CircleCheck} label="Terminées" value={d.statusCounts.completed} />
        </dl>

        {d.overdue.length > 0 && (
          <div className="flex gap-3 rounded-xl bg-warn-soft p-4 text-sm text-warn xl:col-span-3">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>
              Date dépassée, statut à mettre à jour :{" "}
              {d.overdue.slice(0, 3).map(({ intervention: i }, n) => (
                <span key={i.id}>
                  {n > 0 && ", "}
                  <Link href={`/calendrier/${i.id}`} className="font-medium underline">{i.title}</Link>
                </span>
              ))}
              {d.overdue.length > 3 && ` et ${d.overdue.length - 3} de plus`}.
            </p>
          </div>
        )}

        <Panel title="Dépenses par mois" className="xl:col-span-2">
          {d.byMonth.length > 0 ? (
            <MonthlyChart data={d.byMonth} />
          ) : (
            <EmptyState action={<AddButton target={{ kind: "expense" }} />}>
              Le graphique apparaîtra dès votre première dépense payée.
            </EmptyState>
          )}
        </Panel>
        <Panel title="Dépensé par catégorie">
          {d.byCategory.length > 0 ? (
            <CategoryBars data={d.byCategory} />
          ) : (
            <EmptyState>Aucune dépense payée pour l’instant.</EmptyState>
          )}
        </Panel>

        <Panel
          title="Dépenses récentes"
          className="xl:col-span-2"
          action={<Link href="/depenses" className={more}>Toutes les dépenses</Link>}
        >
          {d.recentExpenses.length > 0 ? (
            <ExpenseTable rows={d.recentExpenses} compact />
          ) : (
            <EmptyState>Vos dernières dépenses s’afficheront ici.</EmptyState>
          )}
        </Panel>
        <Panel title="Prochaines interventions" action={<Link href="/calendrier" className={more}>Calendrier</Link>}>
          {d.upcoming.length > 0 ? (
            <InterventionList rows={d.upcoming} showBadge={false} />
          ) : (
            <EmptyState action={<AddButton target={{ kind: "intervention" }} variant="secondary" />}>
              Aucune intervention planifiée.
            </EmptyState>
          )}
        </Panel>
      </div>
    </>
  );
}

function Figure({ label, cents, tone = "" }: { label: string; cents: number | null; tone?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`mt-1 font-display text-xl font-semibold whitespace-nowrap sm:text-3xl ${tone}`}>
        {cents === null ? "À définir" : formatEuros(cents)}
      </dd>
    </div>
  );
}

function Count({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse justify-end gap-1 rounded-xl border border-line bg-surface p-4 sm:flex-row-reverse sm:items-center sm:justify-end sm:gap-3">
      <dt className="flex items-center gap-1.5 text-xs text-muted sm:text-sm">
        <Icon className="hidden size-4 sm:block" aria-hidden />
        <span><span className="sr-only">Interventions </span>{label}</span>
      </dt>
      <dd className="font-display text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
