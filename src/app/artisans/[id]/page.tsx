import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddButton, OpenButton } from "@/components/composer";
import { ExpenseTable } from "@/components/expense-table";
import { Facts } from "@/components/facts";
import { InterventionList } from "@/components/intervention-list";
import { EmptyState, PageHeader, Panel } from "@/components/ui";
import { getDb } from "@/db/client";
import { formatEuros } from "@/lib/money";
import { getContractor } from "@/server/contractors";
import { getExpenseTotals } from "@/server/expenses";

export default async function ContractorPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const db = getDb();
  const data = Number.isInteger(id) && id > 0 ? getContractor(db, id) : null;
  if (!data) notFound();
  const { contractor: c, expenses, interventions } = data;
  const totals = getExpenseTotals(db, { contractorId: id });

  return (
    <>
      <Link href="/artisans" className="mb-3 inline-flex items-center gap-1.5 py-1 text-sm font-medium text-work hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> Artisans
      </Link>
      <PageHeader title={c.name}><OpenButton target={{ kind: "contractor", contractor: c }} /></PageHeader>
      <div className="grid items-start gap-4 xl:grid-cols-3">
        <Panel title="Fiche">
          <Facts
            items={[
              ["Type de travaux", c.trade ?? "Non précisé"],
              ["Téléphone", c.phone && <a className="text-work hover:underline" href={`tel:${c.phone.replace(/\s/g, "")}`}>{c.phone}</a>],
              ["E-mail", c.email && <a className="text-work hover:underline" href={`mailto:${c.email}`}>{c.email}</a>],
              ["Adresse", c.address],
              ["Total facturé", formatEuros(totals.amountCents)],
              ["Payé", formatEuros(totals.paidCents)],
              ["Reste à payer", formatEuros(totals.dueCents)],
              ["Notes", c.notes],
            ]}
          />
        </Panel>
        <div className="grid min-w-0 gap-4 xl:col-span-2">
          <Panel title="Dépenses" action={<AddButton variant="quiet" target={{ kind: "expense", preset: { contractorId: id } }} />}>
            {expenses.length > 0 ? <ExpenseTable rows={expenses} hideContractor /> : <EmptyState>Aucune dépense avec cet artisan.</EmptyState>}
          </Panel>
          <Panel title="Interventions" action={<AddButton variant="quiet" target={{ kind: "intervention", preset: { contractorId: id } }} />}>
            {interventions.length > 0 ? (
              <InterventionList rows={interventions.map((intervention) => ({ intervention }))} />
            ) : (
              <EmptyState>Aucune intervention avec cet artisan.</EmptyState>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
