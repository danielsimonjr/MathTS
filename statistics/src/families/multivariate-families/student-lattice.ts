/**
 * Lattice estimate of a multivariate t rectangle probability in four or more dimensions
 * (Genz and Bretz): one lattice coordinate for the radial variable, and one for each normal
 * variable but the last.
 *
 * @packageDocumentation
 */
import { type f64 } from '../types.js';
import { normalIsfStd, normalSfStd } from '../family-core/tail-math.js';
import { createRng } from '../../probability-laws/seeded.js';
import { type MvnCdfOptions, type RectangleProbability } from './normal-orthant.js';

/** `P(from < Z < to)` in the tail where it does not cancel. */
function interval(from: f64, to: f64): f64 {
  if (!(to > from)) return 0;
  return from > 0 ? normalSfStd(from) - normalSfStd(to) : normalSfStd(-to) - normalSfStd(-from);
}

/** Cholesky factor of a correlation matrix with the variables in the given order. */
function orderedFactor(corr: readonly (readonly f64[])[], order: readonly number[]): f64[][] {
  const L = order.map(() => new Array<f64>(order.length).fill(0));
  order.forEach((row, i) => {
    for (let j = 0; j <= i; j++) {
      let s = corr[row][order[j]];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j && !(s > 0)) {
        throw new RangeError('studentLattice: the correlation matrix is not positive definite');
      }
      L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j];
    }
  });
  return L;
}

/**
 * Sample points of a one-dimensional density: `u(w)` inverts a piecewise linear approximation of
 * the density, and the weight corrects that approximation. The weights also normalize the density:
 * the trapezoidal sum of a smooth function that vanishes at both ends has an error near rounding.
 */
function densityMap(
  density: (u: f64) => f64,
  left: f64,
  right: f64
): (w: f64) => { u: f64; weight: f64 } {
  const cells = 1024;
  const h = (right - left) / cells;
  const at = Float64Array.from({ length: cells + 1 }, (_, i) => density(left + i * h));
  const cumulative = new Float64Array(cells + 1);
  for (let i = 0; i < cells; i++) {
    cumulative[i + 1] = cumulative[i] + (h * (at[i] + at[i + 1])) / 2;
  }
  const total = cumulative[cells];
  return (w) => {
    const target = w * total;
    let lo = 0;
    let hi = cells;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cumulative[mid] <= target) lo = mid;
      else hi = mid;
    }
    const slope = (at[hi] - at[lo]) / h;
    const area = Math.max(0, target - cumulative[lo]);
    // Root of area = f0 t + slope t^2 / 2, in the form that has no cancellation.
    const root = Math.sqrt(Math.max(0, at[lo] * at[lo] + 2 * slope * area));
    const t = area === 0 ? 0 : Math.min(h, (2 * area) / (at[lo] + root));
    const u = left + lo * h + t;
    const linear = at[lo] + slope * t;
    return { u, weight: linear > 0 ? density(u) / linear : 0 };
  };
}

/**
 * `P(a < Z / s < b)` for a normal vector with the correlation `corr`, where `u = ln s` has the
 * given density on `[left, right]`. The error estimate is three standard errors.
 */
export function studentLattice(
  a: readonly f64[],
  b: readonly f64[],
  corr: readonly (readonly f64[])[],
  radial: { density: (u: f64) => f64; left: f64; right: f64 },
  options: MvnCdfOptions
): RectangleProbability {
  const d = a.length;
  // The variables with the smallest probability come first: they carry most of the variation.
  const chance = a.map((v, i) => interval(v, b[i]));
  const order = a.map((_, i) => i).sort((i, j) => chance[i] - chance[j]);
  const L = orderedFactor(corr, order);
  const lower = order.map((i) => a[i]);
  const upper = order.map((i) => b[i]);
  const map = densityMap(radial.density, radial.left, radial.right);

  const z = new Float64Array(d);
  const integrand = (w: Float64Array): f64 => {
    const { u, weight } = map(w[0]);
    const s = Math.exp(u);
    let product = weight;
    for (let i = 0; i < d; i++) {
      let shift = 0;
      for (let k = 0; k < i; k++) shift += L[i][k] * z[k];
      const from = (lower[i] * s - shift) / L[i][i];
      const to = (upper[i] * s - shift) / L[i][i];
      const p = interval(from, to);
      if (p === 0) return 0;
      product *= p;
      if (i === d - 1) break;
      const v =
        from > 0
          ? normalIsfStd(normalSfStd(from) - w[i + 1] * p)
          : -normalIsfStd(normalSfStd(-from) + w[i + 1] * p);
      z[i] = Number.isFinite(v) ? v : Number.isFinite(from) ? from : to;
    }
    return product;
  };

  const absTol = options.absTol ?? 1e-5;
  const maxPoints = options.maxPoints ?? 200_000 * d;
  if (!(maxPoints > 0 && maxPoints <= 1e9)) {
    throw new RangeError('multivariateTDist: maxPoints must be positive and at most 1e9');
  }
  const uniform = createRng(options.seed ?? 0);
  const step: f64[] = [];
  for (let q = 2; step.length < d; q++) {
    let prime = true;
    for (let f = 2; f * f <= q; f++) if (q % f === 0) prime = false;
    if (prime) step.push(Math.sqrt(q) % 1);
  }
  const shifts = 12;
  const w = new Float64Array(d);
  const mirrored = new Float64Array(d);
  let used = 0;
  for (let points = 512; ; points *= 2) {
    const means: f64[] = [];
    for (let s = 0; s < shifts; s++) {
      const shift = Float64Array.from({ length: d }, () => uniform());
      let sum = 0;
      for (let i = 1; i <= points; i++) {
        for (let j = 0; j < d; j++) {
          // The baker's transform makes the integrand periodic.
          w[j] = Math.abs(2 * ((i * step[j] + shift[j]) % 1) - 1);
          mirrored[j] = 1 - w[j];
        }
        sum += (integrand(w) + integrand(mirrored)) / 2;
      }
      means.push(sum / points);
    }
    used += 2 * shifts * points;
    const mean = means.reduce((acc, v) => acc + v, 0) / shifts;
    const spread = means.reduce((acc, v) => acc + (v - mean) ** 2, 0);
    const error = 3 * Math.sqrt(spread / (shifts * (shifts - 1)));
    if (error <= absTol || used + 4 * shifts * points > maxPoints) return { value: mean, error };
  }
}
