"use client";

import type { EventApi, EventChangeArg, EventInput } from "@fullcalendar/core";
import frLocale from "@fullcalendar/core/locales/fr";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { rescheduleAction } from "@/actions/interventions";
import { INTERVENTION_STATUS_LABELS, INTERVENTION_STATUSES, type InterventionStatus } from "@/lib/constants";
import { addDays, formatRange } from "@/lib/dates";
import type { InterventionRow } from "@/server/interventions";
import { useComposer } from "./composer";
import { Button, INTERVENTION_ICONS } from "./ui";

type Notice = { text: string; undo?: () => void };

/** FullCalendar appends the browser's UTC offset; only the wall-clock part is stored. */
const wallClock = (iso: string) => iso.slice(0, 16);

/**
 * Work lasting several days is drawn as a bar across those days, without its daily hours.
 * Moving a bar therefore changes the dates and keeps the hours it was created with.
 */
function scheduleOf(event: EventApi) {
  const { startsAt, endsAt } = event.extendedProps as { startsAt: string; endsAt: string };
  if (!event.allDay) return { startsAt: wallClock(event.startStr), endsAt: wallClock(event.endStr) };
  const firstDay = event.startStr.slice(0, 10);
  // The calendar's end date is exclusive, and absent for a single day.
  const lastDay = event.endStr ? addDays(event.endStr.slice(0, 10), -1) : firstDay;
  return { startsAt: `${firstDay}T${startsAt.slice(11)}`, endsAt: `${lastDay}T${endsAt.slice(11)}` };
}

export function Calendar({ rows }: { rows: InterventionRow[] }) {
  const calendar = useRef<FullCalendar>(null);
  const [view, setView] = useState({ title: "", type: "dayGridMonth" });
  const [notice, setNotice] = useState<Notice | null>(null);
  const router = useRouter();
  const open = useComposer();
  const api = () => calendar.current!.getApi();

  const events: EventInput[] = rows.map(({ intervention: i, contractorName }) => ({
    id: String(i.id),
    title: i.title,
    ...(i.startsAt.slice(0, 10) === i.endsAt.slice(0, 10)
      ? { start: i.startsAt, end: i.endsAt }
      : { allDay: true, start: i.startsAt.slice(0, 10), end: addDays(i.endsAt.slice(0, 10), 1) }),
    classNames: [`event-${i.status}`],
    editable: i.status === "planned" || i.status === "in_progress",
    extendedProps: { status: i.status, contractorName, startsAt: i.startsAt, endsAt: i.endsAt },
  }));

  const reschedule = async ({ event, oldEvent, revert }: EventChangeArg) => {
    const id = Number(event.id);
    if (oldEvent.allDay && !event.allDay) {
      revert();
      return setNotice({ text: "Pour changer les heures, ouvrez l’intervention." });
    }
    const next = scheduleOf(event);
    const { startsAt, endsAt } = oldEvent.extendedProps as { startsAt: string; endsAt: string };
    const result = await rescheduleAction(id, next).catch(() => null);
    if (!result?.ok) {
      revert();
      return setNotice({ text: result?.message ?? "Le déplacement a échoué. Réessayez." });
    }
    setNotice({
      text: `${event.title} : ${formatRange(next.startsAt, next.endsAt)}`,
      undo: async () => {
        const undone = await rescheduleAction(id, { startsAt, endsAt }).catch(() => null);
        setNotice(undone?.ok ? null : { text: "L’annulation a échoué. Réessayez." });
      },
    });
  };

  return (
    <div className="calendar">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button variant="quiet" className="px-2.5!" aria-label="Précédent" onClick={() => api().prev()}>
            <ChevronLeft className="size-5" aria-hidden />
          </Button>
          <Button variant="quiet" className="px-2.5!" aria-label="Suivant" onClick={() => api().next()}>
            <ChevronRight className="size-5" aria-hidden />
          </Button>
          <h2 className="ml-1 text-lg font-semibold first-letter:uppercase" aria-live="polite">{view.title}</h2>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => api().today()}>Aujourd’hui</Button>
          <div className="flex rounded-lg border border-line p-0.5" role="group" aria-label="Affichage">
            {[["dayGridMonth", "Mois"], ["timeGridWeek", "Semaine"]].map(([type, label]) => (
              <button
                key={type}
                type="button"
                aria-pressed={view.type === type}
                onClick={() => api().changeView(type!)}
                className="rounded-md px-3 text-sm font-medium text-muted hover:text-ink aria-pressed:bg-work aria-pressed:text-white"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className={view.type === "timeGridWeek" ? "min-w-2xl" : ""}>
          <FullCalendar
            ref={calendar}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            locale={frLocale}
            headerToolbar={false}
            height="auto"
            events={events}
            datesSet={(d) => setView({ title: d.view.title, type: d.view.type })}
            allDayText="Jours"
            forceEventDuration
            slotMinTime="06:00:00"
            slotMaxTime="22:00:00"
            nowIndicator
            dayMaxEvents={3}
            eventDisplay="block"
            eventContent={({ event, timeText, view: v }) => {
              const Icon = INTERVENTION_ICONS[event.extendedProps.status as InterventionStatus];
              return (
                <div className="flex min-w-0 items-start gap-1 px-1 py-0.5 leading-snug">
                  <Icon className="mt-0.5 hidden size-3 shrink-0 sm:block" aria-hidden />
                  <span className={`event-title min-w-0 ${v.type === "dayGridMonth" ? "truncate" : ""}`}>
                    <span className="hidden tabular-nums sm:inline">{timeText} </span>
                    <span className="font-medium">{event.title}</span>
                    {v.type === "timeGridWeek" && event.extendedProps.contractorName && (
                      <span className="block opacity-80">{event.extendedProps.contractorName}</span>
                    )}
                  </span>
                </div>
              );
            }}
            eventClick={({ event }) => router.push(`/calendrier/${event.id}`)}
            dateClick={({ dateStr, allDay }) => {
              const startsAt = allDay ? `${dateStr}T08:00` : wallClock(dateStr);
              open({ kind: "intervention", preset: { startsAt } });
            }}
            eventChange={reschedule}
          />
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        {INTERVENTION_STATUSES.map((s) => (
          <li key={s} className="flex items-center gap-2">
            <span aria-hidden className={`size-3.5 rounded swatch-${s}`} />
            {INTERVENTION_STATUS_LABELS[s]}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted">
        Cliquez sur un jour pour ajouter une intervention, ou faites-la glisser pour la déplacer.
      </p>

      <div role="status" className="fixed inset-x-4 bottom-24 z-30 mx-auto w-fit max-w-full lg:bottom-6">
        {notice && (
          <div className="flex items-center gap-2 rounded-lg bg-ink py-1.5 pr-1.5 pl-4 text-sm text-white shadow-lg">
            <span className="py-1.5">{notice.text}</span>
            {notice.undo && (
              <button type="button" onClick={notice.undo} className="h-10 rounded-md px-3 font-medium text-tape hover:bg-white/10">
                Annuler
              </button>
            )}
            <button type="button" onClick={() => setNotice(null)} className="h-10 rounded-md px-3 hover:bg-white/10">
              Fermer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
