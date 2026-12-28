import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddButton, OpenButton } from "@/components/composer";
import { ExpenseTable } from "@/components/expense-table";
import { Facts } from "@/components/facts";
import { StatusSelect } from "@/components/status-select";
import { EmptyState, PageHeader, Panel } from "@/components/ui";
import { getDb } from "@/db/client";
import { formatRange } from "@/lib/dates";
import { formatEuros } from "@/lib/money";
import { getIntervention } from "@/server/interventions";

export default async function InterventionPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const data = Number.isInteger(id) && id > 0 ? getIntervention(getDb(), id) : null;
  if (!data) notFound();
  const { intervention: i, contractorName, expenses, linkedTotalCents, actualCostCents } = data;
  const gap =
    i.estimatedCostCents !== null && actualCostCents !== null ? actualCostCents - i.estimatedCostCents : null;

  return (
    <>
      <Link href="/calendrier" className="mb-3 inline-flex items-center gap-1.5 py-1 text-sm font-medium text-work hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> Calendrier
      </Link>
      <PageHeader title={i.title}><OpenButton target={{ kind: "intervention", intervention: i }} /></PageHeader>
      <div className="grid items-start gap-4 xl:grid-cols-3">
        <Panel title="Détails">
          <div className="mb-5"><StatusSelect id={i.id} status={i.status} /></div>
          <Facts
            items={[
              ["Dates", formatRange(i.startsAt, i.endsAt)],
              ["Artisan", contractorName && <Link className="text-work hover:underline" href={`/artisans/${i.contractorId}`}>{contractorName}</Link>],
              ["Description", i.description],
              ["Notes", i.notes],
            ]}
          />
        </Panel>
        <div className="grid min-w-0 gap-4 xl:col-span-2">
          <Panel title="Coûts">
            <dl className="grid grid-cols-2 gap-5 sm:grid-cols-3">
              <Cost label="Estimé" value={i.estimatedCostCents === null ? "Non renseigné" : formatEuros(i.estimatedCostCents)} />
              <Cost
                label="Réel"
                value={actualCostCents === null ? "Pas encore connu" : formatEuros(actualCostCents)}
                note={i.actualCostCents !== null ? "Saisi à la main" : linkedTotalCents !== null ? "Total des dépenses liées" : undefined}
              />
              {gap !== null && (
                <Cost
                  label="Écart"
                  value={gap === 0 ? "Aucun" : `${gap > 0 ? "+" : "−"} ${formatEuros(Math.abs(gap))}`}
                  tone={gap > 0 ? "text-bad" : "text-ok"}
                />
              )}
            </dl>
          </Panel>
          <Panel
            title="Dépenses liées"
            action={<AddButton variant="quiet" target={{ kind: "expense", preset: { interventionId: id, contractorId: i.contractorId } }} />}
          >
            {expenses.length > 0 ? (
              <ExpenseTable rows={expenses.map((e) => ({ ...e, interventionTitle: null }))} />
            ) : (
              <EmptyState>Aucune dépense liée à cette intervention.</EmptyState>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

function Cost({ label, value, note, tone = "" }: { label: string; value: string; note?: string; tone?: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`mt-0.5 font-display text-xl font-semibold ${tone}`}>{value}</dd>
      {note && <dd className="text-xs text-muted">{note}</dd>}
    </div>
  );
}
