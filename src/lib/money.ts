/** Amounts are integers in cents everywhere. Floats never touch a total. */

const MAX_CENTS = 10_000_000_000; // 100 M€

const full = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const whole = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export function formatEuros(cents: number): string {
  return (cents % 100 === 0 ? whole : full).format(cents / 100);
}

/** Value for an input field: "1250,50". */
export function centsToInput(cents: number | null | undefined): string {
  if (cents == null) return "";
  const euros = Math.trunc(cents / 100);
  const rest = cents % 100;
  return rest === 0 ? String(euros) : `${euros},${String(rest).padStart(2, "0")}`;
}

/**
 * Parses what a French user types: "1250", "1 250,50 €", "1250.5".
 * Returns null when the text is not an unambiguous amount ("1.250" could mean two things).
 */
export function parseEuros(input: string): number | null {
  const text = input.replace(/[\s€]/g, "");
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(text);
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return cents <= MAX_CENTS ? cents : null;
}
