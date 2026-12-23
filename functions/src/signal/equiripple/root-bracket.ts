/**
 * Root of a monotone function for the designs that adjust one parameter until a ripple is met.
 *
 * @packageDocumentation
 */

/**
 * Point in `(lo, hi)` where the increasing or decreasing function `g` is 0, or `undefined` if it has
 * one sign there. The search starts at `guess` with steps of `width`; then the Illinois variant of
 * the rule of false position refines the bracket until `|g| < tolerance`.
 */
export function monotoneRoot(
  g: (x: number) => number,
  range: readonly [number, number],
  guess: number,
  width: number,
  tolerance: number
): number | undefined {
  const [lo, hi] = range;
  let a = Math.min(hi, Math.max(lo, guess));
  let ga = g(a);
  if (Math.abs(ga) < tolerance) return a;
  let b = a;
  let gb = ga;
  // Walk to both sides in turn until the sign changes.
  for (let step = width; ; step *= 2) {
    const [below, above] = [Math.max(lo, guess - step), Math.min(hi, guess + step)];
    const gBelow = g(below);
    if (Math.sign(gBelow) !== Math.sign(ga)) {
      [b, gb] = [below, gBelow];
      break;
    }
    const gAbove = g(above);
    if (Math.sign(gAbove) !== Math.sign(ga)) {
      [b, gb] = [above, gAbove];
      break;
    }
    if (below === lo && above === hi) return undefined;
  }
  for (let i = 0; i < 80; i++) {
    const x = (a * gb - b * ga) / (gb - ga);
    const v = g(x);
    if (Math.abs(v) < tolerance || Math.abs(b - a) < 1e-14) return x;
    if (Math.sign(v) === Math.sign(gb)) {
      ga /= 2;
    } else {
      a = b;
      ga = gb;
    }
    b = x;
    gb = v;
  }
  return b;
}
