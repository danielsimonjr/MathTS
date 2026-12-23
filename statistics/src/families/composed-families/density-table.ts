import { type f64 } from '../types.js';

/** A density that is known on a finite interval through piecewise Chebyshev series. */
export interface DensityTable {
  pdf: (x: f64) => f64;
  /** Integral from the lower end to `x`. */
  cdf: (x: f64) => f64;
  /** Integral from `x` to the upper end. */
  sf: (x: f64) => f64;
  /** The point with a given share of the whole integral below it. */
  quantile: (p: f64) => f64;
}

interface Panel {
  a: f64;
  b: f64;
  /** Chebyshev coefficients of the density. */
  coef: Float64Array;
  /** Chebyshev coefficients of its integral from `a`. */
  integral: Float64Array;
  mass: f64;
}

const DEGREE = 24;
const MAX_DEPTH = 90;

/** Clenshaw summation at `t` in [-1, 1]. */
function chebyshevSum(c: Float64Array, t: f64): f64 {
  let [b1, b2] = [0, 0];
  for (let k = c.length - 1; k > 0; k--) [b1, b2] = [2 * t * b1 - b2 + c[k], b1];
  return t * b1 - b2 + c[0];
}

/** Series of `f` on `[a, b]` from its values at the roots of a Chebyshev polynomial. */
function buildPanel(f: (x: f64) => f64, a: f64, b: f64): Panel {
  const n = DEGREE;
  const values = Array.from({ length: n }, (_, i) =>
    // Points near an end are measured from that end, so an end at 0 keeps its relative accuracy.
    i < n / 2
      ? f(b - (b - a) * Math.sin((Math.PI * (i + 0.5)) / (2 * n)) ** 2)
      : f(a + (b - a) * Math.sin((Math.PI * (n - i - 0.5)) / (2 * n)) ** 2)
  );
  const coef = Float64Array.from({ length: n }, (_, k) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += values[i] * Math.cos((Math.PI * k * (i + 0.5)) / n);
    return ((k === 0 ? 1 : 2) * s) / n;
  });
  const half = (b - a) / 2;
  const integral = new Float64Array(n + 1);
  for (let k = 1; k <= n; k++) {
    const down = k === 1 ? 2 * coef[0] : coef[k - 1];
    integral[k] = (half * (down - (k + 1 < n ? coef[k + 1] : 0))) / (2 * k);
  }
  integral[0] = -chebyshevSum(integral, -1);
  return { a, b, coef, integral, mass: chebyshevSum(integral, 1) };
}

/** `true` when the last coefficients are rounding noise. */
function resolved(panel: Panel, floor: f64, relTol: f64): boolean {
  let top = 0;
  for (const c of panel.coef) top = Math.max(top, Math.abs(c));
  let end = 0;
  for (let k = DEGREE - 4; k < DEGREE; k++) end = Math.max(end, Math.abs(panel.coef[k]));
  return end <= relTol * top || top * (panel.b - panel.a) <= floor;
}

/**
 * Tabulate a non-negative function on `[low, high]`. Panels are halved until the series has the
 * relative accuracy `relTol`, or until the panel holds a mass below 1e-20, which ends the search near
 * an integrable singularity.
 */
export function tabulateDensity(
  f: (x: f64) => f64,
  low: f64,
  high: f64,
  relTol: f64 = 1e-12
): DensityTable {
  const panels: Panel[] = [];
  const split = (a: f64, b: f64, depth: number): void => {
    const panel = buildPanel(f, a, b);
    const middle = a + (b - a) / 2;
    if (depth >= MAX_DEPTH || resolved(panel, 1e-20, relTol) || !(middle > a && middle < b)) {
      panels.push(panel);
      return;
    }
    split(a, middle, depth + 1);
    split(middle, b, depth + 1);
  };
  split(low, high, 0);
  const below = new Float64Array(panels.length + 1);
  const above = new Float64Array(panels.length + 1);
  panels.forEach((p, i) => (below[i + 1] = below[i] + p.mass));
  for (let i = panels.length - 1; i >= 0; i--) above[i] = above[i + 1] + panels[i].mass;
  const find = (x: f64): number => {
    let [lo, hi] = [0, panels.length - 1];
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (panels[mid].a <= x) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  const local = (p: Panel, x: f64): f64 => (x - p.a - (p.b - x)) / (p.b - p.a);
  const cdf = (x: f64): f64 => {
    if (x <= low) return 0;
    if (x >= high) return below[panels.length];
    const i = find(x);
    return Math.max(0, below[i] + chebyshevSum(panels[i].integral, local(panels[i], x)));
  };
  return {
    pdf: (x) => {
      if (!(x >= low && x <= high)) return 0;
      const p = panels[find(x)];
      return Math.max(0, chebyshevSum(p.coef, local(p, x)));
    },
    cdf,
    sf: (x) => {
      if (x <= low) return above[0];
      if (x >= high) return 0;
      const i = find(x);
      const inside = panels[i].mass - chebyshevSum(panels[i].integral, local(panels[i], x));
      return Math.max(0, above[i + 1] + inside);
    },
    quantile: (p) => {
      let [lo, hi] = [low, high];
      for (let i = 0; i < 60 && hi - lo > 1e-9 * (high - low); i++) {
        const mid = (lo + hi) / 2;
        if (cdf(mid) < p * below[panels.length]) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    },
  };
}
