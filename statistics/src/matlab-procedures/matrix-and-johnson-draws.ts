import { choleskyFactor, validateSpatialMatrix } from '../spatial-clustering/validation.js';
import { assertOptions, finiteSample } from '../families/parametric-families/data-families.js';
import { sampleChisquare } from '../random-generators/samplers-continuous.js';
import { zigguratNormal } from '../random-generators/ziggurat.js';
import {
  fillColumnMajor,
  parseMatlabCallArgs,
  type MatlabRandOptions,
} from '../random-generators/matlab-rng.js';
import { type NumericResult } from '../named-distributions/broadcasting.js';
import { streamOf, type StreamOptions } from './random-stream.js';

/**
 * Random matrix from the inverse Wishart distribution (MATLAB `iwishrnd`). Its inverse has the
 * Wishart distribution with the scale `inv(tau)`; the mean is `tau / (df - p - 1)`.
 * `wishartSample` draws from the Wishart distribution.
 *
 * @param tau - Symmetric positive definite `p x p` scale matrix
 * @param df - Degrees of freedom, above `p - 1`
 * @param options - Random stream (`seed` or `stream`)
 *
 * @example
 * ```ts
 * iwishrnd([[2, 0.5], [0.5, 1]], 6, { seed: 1 }); // a symmetric positive definite 2 x 2 matrix
 * ```
 */
export function iwishrnd(
  tau: readonly (readonly number[])[],
  df: number,
  options: StreamOptions = {}
): number[][] {
  const fn = 'iwishrnd';
  assertOptions(fn, options, ['stream', 'seed']);
  const scale = validateSpatialMatrix(tau, fn, 'tau');
  const p = scale.length;
  if (scale[0].length !== p) throw new RangeError(`${fn}: tau must be square`);
  if (typeof df !== 'number') throw new TypeError(`${fn}: df must be a number`);
  if (!(df > p - 1) || df === Infinity) {
    throw new RangeError(`${fn}: df must be finite and above ${p - 1}`);
  }
  const symmetric = scale.every((r, i) =>
    r.every((v, j) => Math.abs(v - scale[j][i]) <= 1e-10 * Math.sqrt(scale[i][i] * scale[j][j]))
  );
  const factor = symmetric ? choleskyFactor(scale) : null;
  if (factor === null) {
    throw new RangeError(`${fn}: tau must be symmetric and positive definite`);
  }
  const { bitGenerator } = streamOf(fn, options);
  // Bartlett: A A' is a standard Wishart matrix, A lower triangular. With tau = L L' the inverse of
  // inv(L)' A A' inv(L) is T T', T = L inv(A)', solved from A T' = L'.
  const a = scale.map((_, i) =>
    scale.map((__, j) =>
      j > i
        ? 0
        : i === j
          ? Math.sqrt(sampleChisquare(bitGenerator, df - i))
          : zigguratNormal(bitGenerator)
    )
  );
  const t: number[][] = [];
  for (let i = 0; i < p; i++) {
    t.push(
      scale.map((_, r) => {
        let v = factor[r][i];
        for (let j = 0; j < i; j++) v -= a[i][j] * t[j][r];
        return v / a[i][i];
      })
    );
  }
  return scale.map((_, r) => scale.map((__, c) => t.reduce((s, row) => s + row[r] * row[c], 0)));
}

/** Member of the Johnson system: normal, lognormal, unbounded or bounded. */
export type JohnsonType = 'SN' | 'SL' | 'SU' | 'SB';

/** Result of {@link johnsrnd}. */
export interface JohnsonRandomResult {
  /** Random numbers: one number without a size, otherwise an array of that size. */
  r: NumericResult;
  /** Member of the Johnson system that has the four quantiles. */
  type: JohnsonType;
  /**
   * `[gamma, delta, xi, lambda]`: `r = xi + lambda * g((Z - gamma) / delta)` for a standard normal
   * `Z`, where `g(u)` is `u` (SN), `exp(u)` (SL), `sinh(u)` (SU) or `1 / (1 + exp(-u))` (SB).
   */
  coefs: [number, number, number, number];
}

/** Fit the Johnson system to the quantiles at `-3z, -z, z, 3z` (Slifker and Shapiro 1980). */
function johnsonFit(
  z: number,
  q: readonly number[]
): { type: JohnsonType; coefs: JohnsonRandomResult['coefs'] } {
  const m = q[3] - q[2];
  const n = q[1] - q[0];
  const p = q[2] - q[1];
  const middle = (q[1] + q[2]) / 2;
  const ratio = (m * n) / (p * p);
  // The boundary is a curve; quantiles from a normal or lognormal law reach it only to rounding.
  const spread = Math.max(...q.map(Math.abs)) / p;
  if (Math.abs(ratio - 1) <= 1e-12 * Math.max(1, spread)) {
    if (Math.abs(m / p - 1) <= 1e-12 * Math.max(1, spread)) {
      return { type: 'SN', coefs: [0, 1, middle, p / (2 * z)] };
    }
    if (m < p) {
      const mirrored = johnsonFit(z, [-q[3], -q[2], -q[1], -q[0]]);
      const [gamma, delta, xi] = mirrored.coefs;
      // -X is lognormal: X = -xi - exp((Z' - gamma) / delta) with Z' = -Z.
      return { type: 'SL', coefs: [-gamma, -delta, -xi, -1] };
    }
    const r = m / p;
    const delta = (2 * z) / Math.log(r);
    const gamma = delta * Math.log((r - 1) / (p * Math.sqrt(r)));
    return { type: 'SL', coefs: [gamma, delta, middle - (p / 2) * ((r + 1) / (r - 1)), 1] };
  }
  if (ratio > 1) {
    const [a, b] = [m / p, n / p];
    const delta = (2 * z) / Math.acosh((a + b) / 2);
    const gamma = delta * Math.asinh((b - a) / (2 * Math.sqrt(ratio - 1)));
    const lambda = (2 * p * Math.sqrt(ratio - 1)) / ((a + b - 2) * Math.sqrt(a + b + 2));
    return {
      type: 'SU',
      coefs: [gamma, delta, middle + (p * (b - a)) / (2 * (a + b - 2)), lambda],
    };
  }
  const [a, b] = [p / m, p / n];
  const product = (1 + a) * (1 + b);
  const excess = a * b - 1;
  const delta = z / Math.acosh(Math.sqrt(product) / 2);
  const gamma = delta * Math.asinh(((b - a) * Math.sqrt(product - 4)) / (2 * excess));
  const lambda = (p * Math.sqrt((product - 2) ** 2 - 4)) / excess;
  const xi = middle - lambda / 2 + (p * (b - a)) / (2 * excess);
  return { type: 'SB', coefs: [gamma, delta, xi, lambda] };
}

const JOHNSON_TRANSFORM: Record<JohnsonType, (u: number) => number> = {
  SN: (u) => u,
  SL: Math.exp,
  SU: Math.sinh,
  SB: (u) => 1 / (1 + Math.exp(-u)),
};

/**
 * Random numbers from the Johnson system with four given quantiles (MATLAB `johnsrnd`).
 *
 * `quantiles` holds the desired quantiles for the standard normal quantiles -1.5, -0.5, 0.5 and
 * 1.5, or is a `2 x 4` matrix with other (evenly spaced, symmetric) normal quantiles in the first
 * row. The method picks the one member of the system that has them, and gives its coefficients.
 *
 * @param quantiles - Four increasing quantiles, or `[normalQuantiles, quantiles]`
 * @param size - Size as in `rand` (`n` alone is `n x n`), and options (`seed` or `stream`)
 *
 * @example
 * ```ts
 * johnsrnd([-1.5, -0.5, 0.5, 1.5]).type; // 'SN'
 * ```
 */
export function johnsrnd(
  quantiles: readonly number[] | readonly (readonly number[])[],
  ...size: (number | readonly number[] | MatlabRandOptions)[]
): JohnsonRandomResult {
  const fn = 'johnsrnd';
  if (!Array.isArray(quantiles)) throw new TypeError(`${fn}: quantiles must be an array`);
  let normal = [-1.5, -0.5, 0.5, 1.5];
  let wanted: number[];
  if (Array.isArray(quantiles[0])) {
    if (quantiles.length !== 2) throw new RangeError(`${fn}: quantiles must have 2 rows`);
    normal = finiteSample(fn, quantiles[0], 'the normal quantiles');
    wanted = finiteSample(fn, quantiles[1], 'quantiles');
  } else {
    wanted = finiteSample(fn, quantiles, 'quantiles');
  }
  if (normal.length !== 4 || wanted.length !== 4) {
    throw new RangeError(`${fn}: four quantiles are needed`);
  }
  if (wanted.some((v, i) => i > 0 && !(v > wanted[i - 1]))) {
    throw new RangeError(`${fn}: the quantiles must increase`);
  }
  const z = normal[2];
  const target = [-3 * z, -z, z, 3 * z];
  if (!(z > 0) || normal.some((v, i) => Math.abs(v - target[i]) > 1e-10 * z)) {
    throw new RangeError(`${fn}: the normal quantiles must be symmetric and evenly spaced`);
  }
  const { type, coefs } = johnsonFit(z, wanted);
  const [gamma, delta, xi, lambda] = coefs;
  const { gen, dims } = parseMatlabCallArgs(fn, size);
  const draw = (): number =>
    xi + lambda * JOHNSON_TRANSFORM[type]((zigguratNormal(gen.bitGenerator) - gamma) / delta);
  return { r: dims === null ? draw() : fillColumnMajor(dims, draw), type, coefs };
}
