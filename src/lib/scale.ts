/** Round graduations (1, 2 or 5 × 10ⁿ) from 0 up to at most `max`. */
export function niceStep(max: number, target = 5): number {
  const rough = max / target;
  const power = 10 ** Math.floor(Math.log10(rough));
  const unit = [1, 2, 5, 10].find((n) => n * power >= rough)!;
  return Math.max(unit * power, 1);
}
