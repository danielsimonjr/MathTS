import { type f64 } from '../types.js';

/**
 * 15-point Gauss-Kronrod quadrature nodes and weights on `[-1, 1]` (QUADPACK G7/K15).
 * Stored only for the non-negative half; nodes/weights are symmetric around 0.
 */
const GK15_X: readonly f64[] = [
  0.0, 0.20778495500789848, 0.4058451513773972, 0.5860872354676911, 0.7415311855993945,
  0.8648644233597691, 0.9491079123427585, 0.9914553711208126,
];

const GK15_W: readonly f64[] = [
  0.20948214108472782, 0.20443294007529889, 0.1903505780647854, 0.1690047266392679,
  0.14065325971552592, 0.10479001032225019, 0.06309209262997856, 0.022935322010529224,
];

// Embedded 7-point Gauss rule weights (indices 0, 2, 4, 6 in GK15_X).
const G7_W: readonly f64[] = [
  0.4179591836734694, 0.3818300505051189, 0.27970539148927664, 0.1294849661688697,
];

/** Options for adaptive Gauss-Kronrod quadrature. */
export interface DistQuadOptions {
  /** Absolute error tolerance (default `1e-11`). */
  absTol?: f64;
  /** Relative error tolerance (default `1e-10`). */
  relTol?: f64;
  /** Maximum subintervals (default `256`). */
  maxSubdivisions?: number;
}

interface Panel {
  a: f64;
  b: f64;
  val: f64;
  err: f64;
}

/** Evaluate G7/K15 rule on a finite interval `[a, b]`. */
function gk15Panel(fn: (x: f64) => f64, a: f64, b: f64): Panel {
  const mid = 0.5 * (a + b);
  const half = 0.5 * (b - a);
  const f0 = fn(mid);
  let resK = GK15_W[0] * f0;
  let resG = G7_W[0] * f0;

  for (let i = 1; i < GK15_X.length; i++) {
    const dx = half * GK15_X[i];
    const fSum = fn(mid - dx) + fn(mid + dx);
    resK += GK15_W[i] * fSum;
    if ((i & 1) === 0) {
      resG += G7_W[i >> 1] * fSum;
    }
  }
  const val = resK * half;
  const err = Math.abs(val - resG * half);
  return { a, b, val, err };
}

/**
 * Adaptive 15-point Gauss-Kronrod quadrature on a finite interval `[a, b]`.
 */
function quadFinite(
  fn: (x: f64) => f64,
  a: f64,
  b: f64,
  absTol: f64,
  relTol: f64,
  maxSubdivisions: number
): f64 {
  if (a === b) return 0;
  const sign = a < b ? 1 : -1;
  const lo = a < b ? a : b;
  const hi = a < b ? b : a;

  const panels: Panel[] = [gk15Panel(fn, lo, hi)];
  let total = panels[0].val;
  let totalErr = panels[0].err;

  while (panels.length < maxSubdivisions) {
    const target = Math.max(absTol, relTol * Math.abs(total));
    if (totalErr <= target || !Number.isFinite(total)) break;

    let worstIdx = 0;
    let worstErr = panels[0].err;
    for (let i = 1; i < panels.length; i++) {
      if (panels[i].err > worstErr) {
        worstErr = panels[i].err;
        worstIdx = i;
      }
    }
    const worst = panels[worstIdx];
    const mid = 0.5 * (worst.a + worst.b);
    if (!(mid > worst.a && mid < worst.b)) break;

    const left = gk15Panel(fn, worst.a, mid);
    const right = gk15Panel(fn, mid, worst.b);
    total += left.val + right.val - worst.val;
    totalErr += left.err + right.err - worst.err;
    panels[worstIdx] = left;
    panels.push(right);
  }
  return sign * total;
}

/**
 * Adaptive Gauss-Kronrod quadrature supporting finite, semi-infinite, and doubly-infinite bounds.
 *
 * Uses QUADPACK algebraic variable transformations:
 * - `[a, Infinity)`: `x = a + (1 - t) / t`, `dx = -dt / t^2`, `t in (0, 1]`
 * - `(-Infinity, b]`: `x = b - (1 - t) / t`, `dx = dt / t^2`, `t in (0, 1]`
 * - `(-Infinity, Infinity)`: splits at `center` (default 0) into two semi-infinite integrals.
 */
export function quadGK(
  fn: (x: f64) => f64,
  a: f64,
  b: f64,
  opts: DistQuadOptions = {},
  center = 0
): f64 {
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  if (a === b) return 0;
  if (a > b) return -quadGK(fn, b, a, opts, center);

  const absTol = opts.absTol ?? 1e-11;
  const relTol = opts.relTol ?? 1e-10;
  const maxSub = opts.maxSubdivisions ?? 256;

  const safeEval = (x: f64, jac: f64): f64 => {
    const v = fn(x);
    if (v === 0) return 0;
    const prod = v * jac;
    return Number.isFinite(prod) ? prod : 0;
  };

  if (Number.isFinite(a) && Number.isFinite(b)) {
    return quadFinite(fn, a, b, absTol, relTol, maxSub);
  }
  if (Number.isFinite(a) && b === Infinity) {
    // Split near scale to resolve peak plus algebraic tail.
    const c = Number.isFinite(center) && center > a ? center : a;
    const scale = Math.max(1, Math.abs(c - a));
    const transformed = (t: f64): f64 => {
      if (t <= 0) return 0;
      const x = a + (scale * (1 - t)) / t;
      return safeEval(x, scale / (t * t));
    };
    return quadFinite(transformed, 0, 1, absTol, relTol, maxSub);
  }
  if (a === -Infinity && Number.isFinite(b)) {
    const c = Number.isFinite(center) && center < b ? center : b;
    const scale = Math.max(1, Math.abs(b - c));
    const transformed = (t: f64): f64 => {
      if (t <= 0) return 0;
      const x = b - (scale * (1 - t)) / t;
      return safeEval(x, scale / (t * t));
    };
    return quadFinite(transformed, 0, 1, absTol, relTol, maxSub);
  }
  // Doubly infinite: split at center (e.g. mean or median of a distribution).
  const split = Number.isFinite(center) ? center : 0;
  const left = quadGK(fn, -Infinity, split, {
    absTol: absTol * 0.5,
    relTol,
    maxSubdivisions: maxSub,
  });
  const right = quadGK(fn, split, Infinity, {
    absTol: absTol * 0.5,
    relTol,
    maxSubdivisions: maxSub,
  });
  return left + right;
}

/**
 * Sum `fn(k) * pmf(k)` over integer support `[lo, hi]` (which may have `hi = Infinity` or `lo = -Infinity`).
 * Starts near `center` (e.g. distribution mean/mode) and expands outward until tails vanish.
 */
export function discreteSumExpect(
  fn: (k: f64) => f64,
  pmf: (k: f64) => f64,
  lo: number,
  hi: number,
  center = 0,
  tol = 1e-14,
  maxTerms = 200_000
): f64 {
  if (Number.isNaN(lo) || Number.isNaN(hi)) return NaN;
  const startLo = Number.isFinite(lo) ? Math.ceil(lo) : -Infinity;
  const endHi = Number.isFinite(hi) ? Math.floor(hi) : Infinity;
  if (startLo > endHi) return 0;

  if (Number.isFinite(startLo) && Number.isFinite(endHi) && endHi - startLo <= maxTerms) {
    let sum = 0;
    for (let k = startLo; k <= endHi; k++) {
      const p = pmf(k);
      if (p > 0) sum += fn(k) * p;
    }
    return sum;
  }

  // Infinite or very wide discrete support: expand bidirectionally around center.
  const c = Math.max(
    Number.isFinite(startLo) ? startLo : -1e12,
    Math.min(
      Number.isFinite(endHi) ? endHi : 1e12,
      Math.round(Number.isFinite(center) ? center : 0)
    )
  );
  let sum = 0;
  const pc = pmf(c);
  if (pc > 0) sum += fn(c) * pc;

  // Rightward expansion
  let tinyStreak = 0;
  let k = c + 1;
  let terms = 1;
  while (k <= endHi && terms < maxTerms) {
    const p = pmf(k);
    const term = p > 0 ? fn(k) * p : 0;
    sum += term;
    terms++;
    if (p <= 1e-300 || Math.abs(term) <= tol * Math.max(1, Math.abs(sum))) {
      tinyStreak++;
      if (tinyStreak >= 50) break;
    } else {
      tinyStreak = 0;
    }
    k++;
  }

  // Leftward expansion
  tinyStreak = 0;
  k = c - 1;
  while (k >= startLo && terms < maxTerms) {
    const p = pmf(k);
    const term = p > 0 ? fn(k) * p : 0;
    sum += term;
    terms++;
    if (p <= 1e-300 || Math.abs(term) <= tol * Math.max(1, Math.abs(sum))) {
      tinyStreak++;
      if (tinyStreak >= 50) break;
    } else {
      tinyStreak = 0;
    }
    k--;
  }

  return sum;
}
