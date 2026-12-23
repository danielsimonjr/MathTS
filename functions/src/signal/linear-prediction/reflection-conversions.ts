/**
 * Conversions between the representations of an all-pole model — autocorrelation, prediction
 * filter, reflection coefficients, log-area ratios, inverse sine parameters and line spectral
 * frequencies — as the MATLAB Signal Processing Toolbox names them.
 *
 * @packageDocumentation
 */
import { polyRootsAberth } from '../filters/filter-transforms.js';
import { finiteSignal, type SignalInput } from '../spectral/spectral-options.js';
import {
  levinson,
  monicFilter,
  raiseOrder,
  rlevinson,
  schurrc,
  stepDown,
  type LpcResult,
} from './levinson-durbin.js';

/** Reflection coefficients and the zero-lag autocorrelation. */
export interface ReflectionResult {
  /** Reflection coefficients `[k1, ..., kp]`. */
  k: number[];
  /** Zero-lag autocorrelation (the signal power). */
  r0: number;
}

function reflection(fn: string, k: unknown): number[] {
  const values = finiteSignal(fn, k, 'k', 0);
  const bad = values.findIndex((v) => Math.abs(v) >= 1);
  if (bad >= 0) {
    throw new RangeError(`${fn}: |k| must be below 1 (got ${values[bad]} at index ${bad})`);
  }
  return values;
}

function finiteScalar(fn: string, name: string, v: unknown): number {
  if (typeof v !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isFinite(v)) throw new RangeError(`${fn}: ${name} must be finite (got ${v})`);
  return v;
}

/**
 * Autocorrelation sequence to prediction polynomial — MATLAB `ac2poly`.
 *
 * @param r - Autocorrelation at the lags `0 .. p`
 * @returns `{ a, e }`
 */
export function ac2poly(r: SignalInput): LpcResult {
  const { a, e } = levinson(finiteSignal('ac2poly', r, 'r'));
  return { a, e };
}

/**
 * Autocorrelation sequence to reflection coefficients — MATLAB `ac2rc`.
 *
 * @param r - Autocorrelation at the lags `0 .. p`
 * @returns `{ k, r0 }`
 */
export function ac2rc(r: SignalInput): ReflectionResult {
  const lags = finiteSignal('ac2rc', r, 'r');
  return { k: schurrc(lags).k, r0: lags[0] };
}

/**
 * Prediction polynomial to autocorrelation sequence — MATLAB `poly2ac`.
 *
 * @param a - Prediction-error filter
 * @param e - Power of its prediction error
 * @returns Autocorrelation at the lags `0 .. p`
 */
export function poly2ac(a: SignalInput, e: number): number[] {
  return rlevinson(monicFilter('poly2ac', a), finiteScalar('poly2ac', 'e', e)).r;
}

/**
 * Prediction polynomial to reflection coefficients — MATLAB `poly2rc`.
 *
 * @param a - Prediction-error filter; it is scaled so that `a[0]` is 1
 * @param e - Power of its prediction error (default 0, which makes `r0` 0 as in MATLAB)
 * @returns `{ k, r0 }`
 * @throws RangeError if a reflection coefficient on the way down is exactly 1 in magnitude
 */
export function poly2rc(a: SignalInput, e = 0): ReflectionResult {
  const filters = stepDown('poly2rc', monicFilter('poly2rc', a));
  const k = filters.slice(1).map((f) => f[f.length - 1]);
  const r0 = k.reduce((power, km) => power / (1 - km * km), finiteScalar('poly2rc', 'e', e));
  return { k, r0 };
}

/**
 * Reflection coefficients to prediction polynomial — MATLAB `rc2poly`.
 *
 * @param k - Reflection coefficients
 * @param r0 - Zero-lag autocorrelation (default 0, which makes the error `e` 0)
 * @returns `{ a, e }`
 */
export function rc2poly(k: SignalInput, r0 = 0): LpcResult {
  const values = finiteSignal('rc2poly', k, 'k', 0);
  const a = values.reduce<number[]>(raiseOrder, [1]);
  const e = values.reduce((power, km) => power * (1 - km * km), finiteScalar('rc2poly', 'r0', r0));
  return { a, e };
}

/**
 * Reflection coefficients to autocorrelation sequence — MATLAB `rc2ac`.
 *
 * @param k - Reflection coefficients, each below 1 in magnitude
 * @param r0 - Zero-lag autocorrelation
 * @returns Autocorrelation at the lags `0 .. p`
 */
export function rc2ac(k: SignalInput, r0: number): number[] {
  const { a, e } = rc2poly(reflection('rc2ac', k), finiteScalar('rc2ac', 'r0', r0));
  return rlevinson(a, e).r;
}

/** Inverse sine parameters `(2 / pi) asin(k)` of reflection coefficients — MATLAB `rc2is`. */
export function rc2is(k: SignalInput): number[] {
  return reflection('rc2is', k).map((v) => (2 / Math.PI) * Math.asin(v));
}

/** Reflection coefficients `sin(pi g / 2)` of inverse sine parameters — MATLAB `is2rc`. */
export function is2rc(g: SignalInput): number[] {
  return finiteSignal('is2rc', g, 'g', 0).map((v) => {
    if (Math.abs(v) > 1) {
      throw new RangeError(`is2rc: an inverse sine parameter must be within [-1, 1] (got ${v})`);
    }
    return Math.sin((v * Math.PI) / 2);
  });
}

/** Log-area ratios `log((1 + k) / (1 - k))` of reflection coefficients — MATLAB `rc2lar`. */
export function rc2lar(k: SignalInput): number[] {
  return reflection('rc2lar', k).map((v) => 2 * Math.atanh(v));
}

/** Reflection coefficients `tanh(g / 2)` of log-area ratios — MATLAB `lar2rc`. */
export function lar2rc(g: SignalInput): number[] {
  return finiteSignal('lar2rc', g, 'g', 0).map((v) => Math.tanh(v / 2));
}

/** Quotient of a polynomial (descending powers) by a monic divisor that divides it exactly. */
function exactQuotient(p: readonly number[], d: readonly number[]): number[] {
  const rest = p.slice();
  const degree = p.length - d.length;
  for (let i = 0; i <= degree; i++) {
    for (let j = 1; j < d.length; j++) rest[i + j] -= rest[i] * d[j];
  }
  return rest.slice(0, degree + 1);
}

/** Angles in `(0, pi)` of the unit-circle roots of a palindromic polynomial of even degree. */
function unitCircleAngles(p: readonly number[]): number[] {
  return polyRootsAberth(p)
    .filter((z) => z.im > 0)
    .map((z) => Math.atan2(z.im, z.re));
}

/**
 * Line spectral frequencies of a prediction polynomial — MATLAB `poly2lsf`.
 *
 * They are the angles of the roots of the sum and the difference polynomial of `a`, which
 * interlace on the unit circle when `a` is minimum phase.
 *
 * @param a - Prediction-error filter with all roots inside the unit circle
 * @returns `p` ascending frequencies in `(0, pi)` rad/sample
 * @throws RangeError if a root is on or outside the unit circle
 */
export function poly2lsf(a: SignalInput): number[] {
  const filter = monicFilter('poly2lsf', a);
  const p = filter.length - 1;
  if (p === 0) return [];
  if (stepDown('poly2lsf', filter).some((f, m) => m > 0 && !(Math.abs(f[m]) < 1))) {
    throw new RangeError('poly2lsf: all roots of a must be inside the unit circle');
  }
  const forward = [...filter, 0];
  const difference = forward.map((v, i) => v - forward[p + 1 - i]);
  const sum = forward.map((v, i) => v + forward[p + 1 - i]);
  // The difference has a root at 1 (and at -1 for odd p); the sum has a root at -1 for even p.
  const P = exactQuotient(difference, p % 2 === 0 ? [1, -1] : [1, 0, -1]);
  const Q = p % 2 === 0 ? exactQuotient(sum, [1, 1]) : sum;
  return [...unitCircleAngles(P), ...unitCircleAngles(Q)].sort((x, y) => x - y);
}

/** Product of the factors `1 - 2 cos(w) z^-1 + z^-2`. */
function unitCirclePolynomial(angles: readonly number[]): number[] {
  return angles.reduce<number[]>(
    (acc, w) => {
      const c = -2 * Math.cos(w);
      return Array.from(
        { length: acc.length + 2 },
        (_, i) => (acc[i] ?? 0) + c * (acc[i - 1] ?? 0) + (acc[i - 2] ?? 0)
      );
    },
    [1]
  );
}

function multiply(p: readonly number[], q: readonly number[]): number[] {
  const out = new Array<number>(p.length + q.length - 1).fill(0);
  p.forEach((a, i) => q.forEach((b, j) => (out[i + j] += a * b)));
  return out;
}

/**
 * Prediction polynomial of line spectral frequencies — MATLAB `lsf2poly`, the inverse of
 * {@link poly2lsf}.
 *
 * @param lsf - Frequencies in `[0, pi]` rad/sample, in any order
 * @returns Prediction-error filter `[1, a1, ..., ap]`
 */
export function lsf2poly(lsf: SignalInput): number[] {
  const w = finiteSignal('lsf2poly', lsf, 'lsf', 0).sort((a, b) => a - b);
  const p = w.length;
  if (p > 0 && (w[0] < 0 || w[p - 1] > Math.PI)) {
    throw new RangeError('lsf2poly: line spectral frequencies must be between 0 and pi');
  }
  const Q = unitCirclePolynomial(w.filter((_, i) => i % 2 === 0));
  const P = unitCirclePolynomial(w.filter((_, i) => i % 2 === 1));
  const sum = p % 2 === 0 ? multiply(Q, [1, 1]) : Q;
  const difference = multiply(P, p % 2 === 0 ? [1, -1] : [1, 0, -1]);
  return Array.from({ length: p + 1 }, (_, i) => (sum[i] + difference[i]) / 2);
}
