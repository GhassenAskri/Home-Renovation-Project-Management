import Link from "next/link";
import { formatDate, formatMonthShort, formatRange } from "@/lib/dates";
import type { Intervention } from "@/db/schema";
import { InterventionBadge } from "./ui";

export function InterventionList({
  rows,
  showBadge = true,
}: {
  rows: { intervention: Intervention; contractorName?: string | null }[];
  showBadge?: boolean;
}) {
  return (
    <ul className="divide-y divide-line">
      {rows.map(({ intervention: i, contractorName }) => (
        <li key={i.id}>
          <Link href={`/calendrier/${i.id}`} className="-mx-2 flex items-center gap-4 rounded-lg px-2 py-3 hover:bg-canvas">
            <span aria-hidden className="w-10 shrink-0 text-center leading-tight">
              <span className="block font-display text-xl font-semibold tabular-nums">{formatDate(i.startsAt).slice(0, 2)}</span>
              <span className="block text-xs text-muted">{formatMonthShort(i.startsAt)}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{i.title}</span>
              <span className="block text-xs text-muted">{formatRange(i.startsAt, i.endsAt)}</span>
              {contractorName && <span className="block truncate text-xs text-muted">{contractorName}</span>}
            </span>
            {showBadge && <InterventionBadge status={i.status} />}
          </Link>
        </li>
      ))}
    </ul>
  );
}
