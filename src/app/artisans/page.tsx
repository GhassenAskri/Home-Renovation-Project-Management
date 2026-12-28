import type { Metadata } from "next";
import Link from "next/link";
import { AddButton } from "@/components/composer";
import { EmptyState, PageHeader, Panel } from "@/components/ui";
import { getDb } from "@/db/client";
import { formatEuros } from "@/lib/money";
import { listContractors } from "@/server/contractors";

export const metadata: Metadata = { title: "Artisans" };

export default function ContractorsPage() {
  const rows = listContractors(getDb());
  return (
    <>
      <PageHeader title="Artisans et fournisseurs">
        <AddButton target={{ kind: "contractor" }} />
      </PageHeader>
      <Panel>
        {rows.length === 0 ? (
          <EmptyState action={<AddButton target={{ kind: "contractor" }} />}>
            Enregistrez vos artisans et fournisseurs pour retrouver leurs coordonnées, leurs dépenses et leurs interventions.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map(({ contractor: c, totalCents, paidCents, interventionCount }) => (
              <li key={c.id} className="relative -mx-2 grid gap-x-6 gap-y-1 rounded-lg px-2 py-4 text-sm hover:bg-canvas sm:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <Link href={`/artisans/${c.id}`} className="text-base font-medium after:absolute after:inset-0">{c.name}</Link>
                  <p className="text-muted">{c.trade ?? "Type de travaux non précisé"}</p>
                </div>
                {/* Above the row link, so that calling or writing works from the list. */}
                <div className="relative z-10 flex w-fit max-w-full flex-wrap gap-x-4 text-work">
                  {c.phone && <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="py-1 hover:underline">{c.phone}</a>}
                  {c.email && <a href={`mailto:${c.email}`} className="min-w-0 truncate py-1 hover:underline">{c.email}</a>}
                </div>
                <div className="sm:text-right">
                  <p className="font-medium tabular-nums">{formatEuros(totalCents)}</p>
                  <p className="text-xs text-muted">
                    {totalCents > paidCents ? `${formatEuros(totalCents - paidCents)} à payer, ` : ""}
                    {interventionCount} intervention{interventionCount > 1 ? "s" : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
