/**
 * Rectangle probabilities of the multivariate normal distribution.
 *
 * One dimension is the error function. Two dimensions use Genz's form of the Drezner-Wesolowsky
 * method (about 1e-15). Three dimensions integrate the two-dimensional value over the first
 * variable. Four or more use Genz's separation of variables with a randomly shifted lattice rule,
 * the method of SciPy and of MATLAB `mvncdf`.
 *
 * @packageDocumentation
 */
import { type f64 } from '../types.js';
import { quadGK } from '../family-core/quadrature.js';
import { normalIsfStd, normalSfStd } from '../family-core/tail-math.js';
import { LATTICES } from './lattice-table.js';
import { createRng } from '../../probability-laws/seeded.js';

/** Options of the multivariate normal distribution function. */
export interface MvnCdfOptions {
  /** Lower limits of the rectangle (default: `-Infinity` in every dimension). */
  lower?: ArrayLike<number>;
  /** Absolute error target for four or more dimensions (default 1e-5). */
  absTol?: number;
  /** Largest number of lattice points for four or more dimensions (default 200,000 x dimension). */
  maxPoints?: number;
  /** Seed of the random lattice shifts (default 0, so results repeat). */
  seed?: number | string;
}

/** A probability with its error estimate (3 standard errors for the lattice rule). */
export interface RectangleProbability {
  value: f64;
  error: f64;
}

/** Gauss-Legendre half rules of 6, 12 and 20 points: `[node, weight]`. */
const LEGENDRE: readonly (readonly (readonly [f64, f64])[])[] = [
  [
    [0.9324695142031522, 0.1713244923791705],
    [0.6612093864662647, 0.3607615730481384],
    [0.238619186083197, 0.4679139345726904],
  ],
  [
    [0.9815606342467191, 0.04717533638651177],
    [0.904117256370475, 0.1069393259953183],
    [0.769902674194305, 0.1600783285433464],
    [0.5873179542866171, 0.2031674267230659],
    [0.3678314989981802, 0.2334925365383547],
    [0.1252334085114692, 0.2491470458134029],
  ],
  [
    [0.9931285991850949, 0.01761400713915212],
    [0.9639719272779138, 0.04060142980038694],
    [0.912234428251326, 0.06267204833410905],
    [0.8391169718222188, 0.08327674157670475],
    [0.7463319064601508, 0.1019301198172404],
    [0.636053680726515, 0.1181945319615184],
    [0.5108670019508271, 0.1316886384491766],
    [0.3737060887154196, 0.1420961093183821],
    [0.2277858511416451, 0.1491729864726037],
    [0.07652652113349732, 0.1527533871307259],
  ],
];

const TWO_PI = 2 * Math.PI;

/** `P(X > h, Y > k)` for a standard bivariate normal pair with the correlation `r` (Genz 2004). */
export function bivariateNormalUpper(h: f64, k: f64, r: f64): f64 {
  if (h === Infinity || k === Infinity) return 0;
  if (h === -Infinity) return normalSfStd(k);
  if (k === -Infinity) return normalSfStd(h);
  const ar = Math.abs(r);
  const rule = LEGENDRE[ar < 0.3 ? 0 : ar < 0.75 ? 1 : 2];
  let hk = h * k;
  let bvn = 0;
  if (ar < 0.925) {
    const hs = (h * h + k * k) / 2;
    const asr = Math.asin(r) / 2;
    for (const [node, weight] of rule) {
      for (const x of [1 - node, 1 + node]) {
        const sn = Math.sin(asr * x);
        bvn += weight * Math.exp((sn * hk - hs) / (1 - sn * sn));
      }
    }
    return (bvn * asr) / TWO_PI + normalSfStd(h) * normalSfStd(k);
  }
  if (r < 0) {
    k = -k;
    hk = -hk;
  }
  if (ar < 1) {
    const as = (1 - r) * (1 + r);
    let a = Math.sqrt(as);
    const bs = (h - k) ** 2;
    const c = (4 - hk) / 8;
    const d = (12 - hk) / 80;
    const asr = -(bs / as + hk) / 2;
    if (asr > -100) {
      bvn = a * Math.exp(asr) * (1 - (c * (bs - as) * (1 - d * bs)) / 3 + c * d * as * as);
    }
    if (-hk < 100) {
      const b = Math.sqrt(bs);
      const sp = Math.sqrt(TWO_PI) * normalSfStd(b / a);
      bvn -= Math.exp(-hk / 2) * sp * b * (1 - (c * bs * (1 - d * bs)) / 3);
    }
    a /= 2;
    for (const [node, weight] of rule) {
      for (const x of [1 - node, 1 + node]) {
        const xs = (a * x) ** 2;
        const exponent = -(bs / xs + hk) / 2;
        if (exponent <= -100) continue;
        const rs = Math.sqrt(1 - xs);
        const sp = 1 + c * xs * (1 + 5 * d * xs);
        const ep = Math.exp((-hk * xs) / (2 * (1 + rs) ** 2)) / rs;
        bvn += a * weight * Math.exp(exponent) * (ep - sp);
      }
    }
    bvn = -bvn / TWO_PI;
  }
  if (r > 0) return bvn + normalSfStd(Math.max(h, k));
  bvn = -bvn;
  if (h < k) {
    bvn += h < 0 ? normalSfStd(-k) - normalSfStd(-h) : normalSfStd(h) - normalSfStd(k);
  }
  return Math.max(0, bvn);
}

/** `P(a < Z < b)` of a standard normal variate, by the tail that keeps the digits. */
function normalInterval(a: f64, b: f64): f64 {
  if (!(b > a)) return 0;
  return a > 0 ? normalSfStd(a) - normalSfStd(b) : normalSfStd(-b) - normalSfStd(-a);
}

/** Rectangle probability of a standard bivariate normal pair. */
function bivariateRectangle(a: readonly f64[], b: readonly f64[], r: f64): f64 {
  const lowerOrthant = (x: f64, y: f64): f64 => bivariateNormalUpper(-x, -y, r);
  let p = lowerOrthant(b[0], b[1]);
  if (a[0] !== -Infinity) p -= lowerOrthant(a[0], b[1]);
  if (a[1] !== -Infinity) p -= lowerOrthant(b[0], a[1]);
  if (a[0] !== -Infinity && a[1] !== -Infinity) p += lowerOrthant(a[0], a[1]);
  return Math.max(0, p);
}

/** Rectangle probability in three dimensions: quadrature over the first variable. */
function trivariateRectangle(
  a: readonly f64[],
  b: readonly f64[],
  corr: readonly (readonly f64[])[]
): f64 {
  const [r12, r13, r23] = [corr[0][1], corr[0][2], corr[1][2]];
  const s2 = Math.sqrt((1 - r12) * (1 + r12));
  const s3 = Math.sqrt((1 - r13) * (1 + r13));
  const partial = Math.max(-1, Math.min(1, (r23 - r12 * r13) / (s2 * s3)));
  const at = (limit: f64, slope: f64, s: f64, z: f64): f64 => (limit - slope * z) / s;
  const inner = (z: f64): f64 =>
    (Math.exp(-0.5 * z * z) / Math.sqrt(TWO_PI)) *
    bivariateRectangle(
      [at(a[1], r12, s2, z), at(a[2], r13, s3, z)],
      [at(b[1], r12, s2, z), at(b[2], r13, s3, z)],
      partial
    );
  const lo = Math.max(a[0], -38);
  const hi = Math.min(b[0], 38);
  if (!(hi > lo)) return 0;
  // Panels at the points where a conditional limit changes sign, and at fixed quantiles.
  const cuts = [lo, hi, -8, -3, 0, 3, 8];
  for (const [limit, slope] of [
    [a[1], r12],
    [b[1], r12],
    [a[2], r13],
    [b[2], r13],
  ]) {
    if (Number.isFinite(limit / slope)) cuts.push(limit / slope);
  }
  const inside = cuts.filter((c) => c >= lo && c <= hi).sort((x, y) => x - y);
  let total = 0;
  for (let i = 0; i + 1 < inside.length; i++) {
    total += quadGK(inner, inside[i], inside[i + 1], {
      absTol: 1e-16,
      relTol: 1e-13,
      maxSubdivisions: 60,
    });
  }
  return total;
}

/** Steps of a lattice: its generator, then square roots of primes for more dimensions. */
function latticeSteps(d: number, points: number, generator: readonly number[]): f64[] {
  const steps = generator.slice(0, d).map((g) => g / points);
  for (let q = 2; steps.length < d; q++) {
    let prime = true;
    for (let f = 2; f * f <= q; f++) if (q % f === 0) prime = false;
    if (prime) steps.push(Math.sqrt(q) % 1);
  }
  return steps;
}

/** Genz's separation of variables with a randomly shifted rank-1 lattice. */
function latticeRectangle(
  a: readonly f64[],
  b: readonly f64[],
  corr: readonly (readonly f64[])[],
  options: MvnCdfOptions
): RectangleProbability {
  const d = a.length;
  // Order the variables by the smallest conditional probability first, and factor on the way.
  const c = corr.map((row) => row.slice());
  const lo = a.slice();
  const hi = b.slice();
  const L: f64[][] = c.map(() => new Array<f64>(d).fill(0));
  const y = new Array<f64>(d).fill(0);
  for (let j = 0; j < d; j++) {
    let best = j;
    let bestP = Infinity;
    let bestSd = 0;
    let limits: [f64, f64] = [0, 0];
    for (let i = j; i < d; i++) {
      let v = c[i][i];
      let shift = 0;
      for (let k = 0; k < j; k++) {
        v -= L[i][k] ** 2;
        shift += L[i][k] * y[k];
      }
      const sd = Math.sqrt(Math.max(v, 1e-300));
      const at: [f64, f64] = [(lo[i] - shift) / sd, (hi[i] - shift) / sd];
      const p = normalInterval(...at);
      if (p < bestP) [best, bestP, bestSd, limits] = [i, p, sd, at];
    }
    if (best !== j) {
      [lo[j], lo[best]] = [lo[best], lo[j]];
      [hi[j], hi[best]] = [hi[best], hi[j]];
      [L[j], L[best]] = [L[best], L[j]];
      [c[j], c[best]] = [c[best], c[j]];
      for (const row of c) [row[j], row[best]] = [row[best], row[j]];
    }
    L[j][j] = bestSd;
    for (let i = j + 1; i < d; i++) {
      let s = c[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      L[i][j] = s / bestSd;
    }
    const phi = (z: f64): f64 => (Number.isFinite(z) ? Math.exp(-0.5 * z * z) : 0);
    y[j] = bestP > 1e-300 ? (phi(limits[0]) - phi(limits[1])) / (Math.sqrt(TWO_PI) * bestP) : 0;
  }

  const absTol = options.absTol ?? 1e-5;
  const maxPoints = options.maxPoints ?? 200_000 * d;
  const rng = createRng(options.seed ?? 0);
  const z = new Float64Array(d);
  const integrand = (w: Float64Array): f64 => {
    let product = 1;
    for (let i = 0; i < d; i++) {
      let shift = 0;
      for (let k = 0; k < i; k++) shift += L[i][k] * z[k];
      const from = (lo[i] - shift) / L[i][i];
      const to = (hi[i] - shift) / L[i][i];
      const p = normalInterval(from, to);
      if (p === 0) return 0;
      product *= p;
      if (i === d - 1) break;
      // Invert in the tail that `from` is in.
      z[i] =
        from > 0
          ? normalIsfStd(normalSfStd(from) - w[i] * p)
          : -normalIsfStd(normalSfStd(-from) + w[i] * p);
      if (!Number.isFinite(z[i])) z[i] = Number.isFinite(from) ? from : to;
    }
    return product;
  };
  const shifts = 12;
  const w = new Float64Array(d);
  const mirrored = new Float64Array(d);
  let used = 0;
  let result: RectangleProbability = { value: NaN, error: Infinity };
  for (const { points, generator } of LATTICES) {
    const cost = 2 * shifts * points;
    if (used > 0 && used + cost > maxPoints) break;
    used += cost;
    const alpha = latticeSteps(d, points, generator);
    let mean = 0;
    let spread = 0;
    for (let s = 1; s <= shifts; s++) {
      const shift = Float64Array.from({ length: d }, () => rng());
      let sum = 0;
      for (let i = 1; i <= points; i++) {
        for (let j = 0; j < d; j++) {
          // The baker's transform makes the integrand periodic.
          w[j] = Math.abs(2 * ((i * alpha[j] + shift[j]) % 1) - 1);
          mirrored[j] = 1 - w[j];
        }
        sum += (integrand(w) + integrand(mirrored)) / 2;
      }
      const delta = sum / points - mean;
      mean += delta / s;
      spread += delta * (sum / points - mean);
    }
    const error = 3 * Math.sqrt(spread / (shifts * (shifts - 1)));
    if (error < result.error) result = { value: mean, error };
    if (error <= absTol) break;
  }
  return result;
}

/**
 * Probability that a normal vector with the given mean and covariance is in the rectangle
 * `lower < x < upper`.
 */
export function normalRectangle(
  mean: readonly f64[],
  cov: readonly (readonly f64[])[],
  lower: readonly f64[],
  upper: readonly f64[],
  options: MvnCdfOptions = {}
): RectangleProbability {
  const d = mean.length;
  if ([...lower, ...upper].some(Number.isNaN)) return { value: NaN, error: NaN };
  const sd = cov.map((row, i) => Math.sqrt(row[i]));
  const a = lower.map((v, i) => (v - mean[i]) / sd[i]);
  const b = upper.map((v, i) => (v - mean[i]) / sd[i]);
  if (a.some((v, i) => !(b[i] > v))) return { value: 0, error: 0 };
  // A variable with no limits integrates to 1.
  const active = a.map((_, i) => i).filter((i) => a[i] !== -Infinity || b[i] !== Infinity);
  const [lo, hi] = [active.map((i) => a[i]), active.map((i) => b[i])];
  const corr = active.map((i) => active.map((j) => (i === j ? 1 : cov[i][j] / (sd[i] * sd[j]))));
  switch (active.length) {
    case 0:
      return { value: 1, error: 0 };
    case 1:
      return { value: normalInterval(lo[0], hi[0]), error: 1e-16 };
    case 2:
      return { value: bivariateRectangle(lo, hi, corr[0][1]), error: 1e-15 };
    case 3:
      return { value: trivariateRectangle(lo, hi, corr), error: 1e-13 };
    default:
      if (d > 500) throw new RangeError('normalRectangle: at most 500 dimensions are supported');
      return latticeRectangle(lo, hi, corr, options);
  }
}
