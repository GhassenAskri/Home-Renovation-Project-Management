import { formatEuros } from "@/lib/money";
import { niceStep } from "@/lib/scale";

/**
 * The budget as a tape measure: yellow is what is left, blue is what has been paid,
 * and the hatched part is billed but not paid yet.
 */
export function BudgetTape({
  budgetCents,
  paidCents,
  dueCents,
}: {
  budgetCents: number;
  paidCents: number;
  dueCents: number;
}) {
  const scale = Math.max(budgetCents, paidCents + dueCents);
  const at = (cents: number) => `${(cents / scale) * 100}%`;
  const step = niceStep(scale, 5);
  const minor = step / 5;
  const over = paidCents + dueCents > budgetCents;
  const usedPercent = Math.round((paidCents / budgetCents) * 100);

  return (
    <div>
      <div
        role="progressbar"
        aria-label="Budget dépensé"
        aria-valuenow={Math.min(usedPercent, 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${formatEuros(paidCents)} dépensés sur ${formatEuros(budgetCents)}, soit ${usedPercent} %`}
        className="relative h-14 overflow-hidden rounded-md bg-tape"
      >
        <div className="absolute inset-y-0 left-0 bg-work" style={{ width: at(paidCents) }} />
        {dueCents > 0 && (
          <div
            className="absolute inset-y-0 border-l-2 border-surface"
            style={{
              left: at(paidCents),
              width: at(dueCents),
              background:
                "repeating-linear-gradient(135deg, var(--color-work) 0 3px, #c9d5ef 3px 9px)",
            }}
          />
        )}
        {Array.from({ length: Math.floor(scale / minor) }, (_, i) => i + 1).map((i) => (
          <span
            key={i}
            aria-hidden
            className={`absolute top-0 w-px ${i % 5 === 0 ? "h-5" : "h-2.5"} ${i * minor <= paidCents ? "bg-white/70" : "bg-ink"}`}
            style={{ left: at(i * minor) }}
          />
        ))}
        {over && (
          <span aria-hidden className="absolute inset-y-0 w-1 bg-bad ring-2 ring-surface" style={{ left: at(budgetCents) }} />
        )}
      </div>
      <div className="relative mt-1.5 h-4 text-xs text-muted tabular-nums" aria-hidden>
        {Array.from({ length: Math.floor(scale / step) + 1 }, (_, i) => i * step).map((cents) => (
          <span
            key={cents}
            className={`absolute whitespace-nowrap ${cents === 0 ? "" : cents > scale * 0.95 ? "-translate-x-full" : "-translate-x-1/2"}`}
            style={{ left: at(cents) }}
          >
            {compact(cents)}
          </span>
        ))}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        <Key className="bg-work">Dépensé ({usedPercent} %)</Key>
        {dueCents > 0 && (
          <Key className="bg-[repeating-linear-gradient(135deg,var(--color-work)_0_2px,#c9d5ef_2px_5px)]">
            Reste à payer
          </Key>
        )}
        {!over && <Key className="bg-tape">Disponible</Key>}
        {over && <Key className="bg-bad">Limite du budget</Key>}
      </ul>
    </div>
  );
}

function Key({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden className={`size-3 rounded-sm ${className}`} />
      {children}
    </li>
  );
}

const compact = (cents: number) =>
  cents >= 100_000_00 || (cents >= 1000_00 && cents % 1000_00 === 0)
    ? `${(cents / 1000_00).toLocaleString("fr-FR")} k€`
    : formatEuros(cents);
