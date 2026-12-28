import Link from "next/link";
import { CATEGORY_LABELS, type ExpenseCategory } from "@/lib/constants";
import { formatMonthShort, formatMonthYear } from "@/lib/dates";
import { formatEuros } from "@/lib/money";
import { niceStep } from "@/lib/scale";

/** Paid amounts per month. Hovering, focusing or tapping a month shows its exact amount. */
export function MonthlyChart({ data }: { data: { month: string; paidCents: number }[] }) {
  const max = Math.max(...data.map((d) => d.paidCents));
  const step = niceStep(max, 4);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const labelEvery = Math.ceil(data.length / 12);

  return (
    <div>
      <div className="flex gap-3">
        <div className="relative h-52 w-14 shrink-0 text-right text-xs text-muted tabular-nums" aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(t / top) * 100}%` }}>
              {formatEuros(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="relative h-52">
            {ticks.map((t) => (
              <span key={t} aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ bottom: `${(t / top) * 100}%` }} />
            ))}
            <ul className="absolute inset-0 flex" aria-label="Dépenses payées par mois">
              {data.map((d, i) => {
                const label = `${formatMonthYear(`${d.month}-01`)} : ${formatEuros(d.paidCents)}`;
                return (
                  <li
                    key={d.month}
                    tabIndex={0}
                    aria-label={label}
                    className="group relative flex flex-1 items-end justify-center rounded hover:bg-work-soft/60"
                  >
                    <span
                      className="w-3/5 max-w-6 rounded-t bg-work"
                      style={{ height: `${(d.paidCents / top) * 100}%` }}
                    />
                    <span
                      aria-hidden
                      className={`pointer-events-none absolute top-0 z-10 hidden rounded-md bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white group-hover:block group-focus:block ${i < data.length / 2 ? "left-0" : "right-0"}`}
                    >
                      {label}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="mt-2 flex text-xs text-muted" aria-hidden>
            {data.map((d, i) => (
              <span key={d.month} className="flex-1 text-center whitespace-nowrap">
                {i % labelEvery === 0 && (
                  <>
                    {formatMonthShort(`${d.month}-01`)}
                    {(i === 0 || d.month.endsWith("-01")) && <span className="block">{d.month.slice(0, 4)}</span>}
                  </>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>
      <details className="mt-4 text-sm">
        <summary className="w-fit rounded font-medium text-work">Voir les chiffres</summary>
        <table className="mt-3 w-full max-w-sm">
          <thead className="sr-only"><tr><th>Mois</th><th>Montant payé</th></tr></thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.month} className="border-b border-line">
                <td className="py-1.5">{formatMonthYear(`${d.month}-01`)}</td>
                <td className="py-1.5 text-right tabular-nums">{formatEuros(d.paidCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

export function CategoryBars({ data }: { data: { category: ExpenseCategory; paidCents: number }[] }) {
  const max = Math.max(...data.map((d) => d.paidCents));
  return (
    <ul className="space-y-1">
      {data.map((d) => (
        <li key={d.category}>
          <Link href={`/depenses?categorie=${d.category}`} className="-mx-2 block rounded-lg px-2 py-2 hover:bg-canvas">
            <span className="flex justify-between gap-4 text-sm">
              <span>{CATEGORY_LABELS[d.category]}</span>
              <span className="font-medium tabular-nums">{formatEuros(d.paidCents)}</span>
            </span>
            <span
              aria-hidden
              className="mt-1.5 block h-2 min-w-1 rounded-r bg-work"
              style={{ width: `${(d.paidCents / max) * 100}%` }}
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
