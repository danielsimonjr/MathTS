import { type f64 } from '../types.js';
import { openUniform } from '../parametric-families/family-helper.js';

/**
 * Random numbers by inversion for a law whose quantile needs many quadratures.
 *
 * The first draw tabulates the distribution function and the density on `cells + 1` points of
 * `[lo, hi]`; a draw then inverts the cubic Hermite interpolant of its cell. The error of the law
 * of a draw is that of the interpolant, `(hi - lo)^4 / cells^4 max |f'''| / 384`. A uniform number
 * beyond the table goes to the exact quantile functions.
 */
export function tabulatedSampler(spec: {
  cdf: (x: f64) => f64;
  pdf: (x: f64) => f64;
  quantile: (p: f64) => f64;
  isf: (q: f64) => f64;
  /** Range of the table; it is read at the first draw. */
  range: () => readonly [f64, f64];
  cells?: number;
}): (rng: () => number) => f64 {
  const cells = spec.cells ?? 400;
  let table: { lo: f64; h: f64; F: Float64Array; f: Float64Array } | undefined;
  const build = (): NonNullable<typeof table> => {
    const [lo, hi] = spec.range();
    const h = (hi - lo) / cells;
    const F = new Float64Array(cells + 1);
    const f = new Float64Array(cells + 1);
    for (let i = 0; i <= cells; i++) {
      F[i] = spec.cdf(lo + i * h);
      f[i] = spec.pdf(lo + i * h);
    }
    return { lo, h, F, f };
  };
  return (rng) => {
    const u = openUniform(rng);
    const { lo, h, F, f } = (table ??= build());
    if (u <= F[0]) return spec.quantile(u);
    if (u >= F[cells]) return spec.isf(1 - u);
    let a = 0;
    let b = cells;
    while (a + 1 < b) {
      const mid = (a + b) >> 1;
      if (F[mid] <= u) a = mid;
      else b = mid;
    }
    // Hermite cubic on [0, 1]; its root by bisection-safeguarded Newton.
    const [y0, y1, d0, d1] = [F[a], F[a + 1], h * f[a], h * f[a + 1]];
    const c2 = 3 * (y1 - y0) - 2 * d0 - d1;
    const c3 = 2 * (y0 - y1) + d0 + d1;
    let left = 0;
    let right = 1;
    let t = y1 > y0 ? (u - y0) / (y1 - y0) : 0.5;
    for (let i = 0; i < 60; i++) {
      const g = y0 + t * (d0 + t * (c2 + t * c3)) - u;
      if (g > 0) right = t;
      else left = t;
      const slope = d0 + t * (2 * c2 + 3 * t * c3);
      let next = t - g / slope;
      if (!(next > left && next < right)) next = (left + right) / 2;
      if (Math.abs(next - t) < 1e-12) break;
      t = next;
    }
    return lo + h * (a + t);
  };
}
