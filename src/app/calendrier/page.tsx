import type { Metadata } from "next";
import { Calendar } from "@/components/calendar";
import { AddButton } from "@/components/composer";
import { InterventionList } from "@/components/intervention-list";
import { EmptyState, PageHeader, Panel } from "@/components/ui";
import { getDb } from "@/db/client";
import { nowLocal } from "@/lib/dates";
import { listInterventions, listOverdue, listUpcoming } from "@/server/interventions";

export const metadata: Metadata = { title: "Calendrier" };

export default function CalendarPage() {
  const db = getDb();
  const now = nowLocal();
  const upcoming = listUpcoming(db, now);
  const overdue = listOverdue(db, now);
  return (
    <>
      <PageHeader title="Calendrier"><AddButton target={{ kind: "intervention" }} /></PageHeader>
      <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel><Calendar rows={listInterventions(db)} /></Panel>
        <div className="grid min-w-0 gap-4">
          {overdue.length > 0 && (
            <Panel title="Date dépassée, statut à mettre à jour"><InterventionList rows={overdue} /></Panel>
          )}
          <Panel title="À venir">
            {upcoming.length > 0 ? (
              <InterventionList rows={upcoming} showBadge={false} />
            ) : (
              <EmptyState>Aucune intervention planifiée.</EmptyState>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
