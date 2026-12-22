import { mathTyped } from '@danielsimonjr/mathts-core';
import { matrixVector, vectorResult, type OutputMatrix } from '../../shared/vector-transform.js';
import {
  assertAllocSize,
  numberVector,
  type VectorMatrix,
  vectorMatrixEntries,
} from '@danielsimonjr/mathts-matrix/internal';
/**
 * Digital filter design + application (Wave D / remaining). FIR window design
 * (`firwin`), IIR Butterworth design (`butter`), the direct-form filter (`lfilter`),
 * and the IIR design plumbing. Zero-phase filtering (`filtfilt`) and `lfilterZi` need
 * an inverse and live in `../signal-filter-extra.ts`. Matches
 * `scipy.signal`. `butter` reuses the core `Complex` type for the analog-pole bilinear-transform pipeline.
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { assertLoopOrder } from '../../shared/limits.js';

/** A real coefficient or sample vector. */
export type Vec = readonly number[] | Float64Array;

type FilterInput = Vec | VectorMatrix;

/**
 * Wraps a `(b, a, x)` filter kernel as a typed function that also takes a vector
 * matrix for any argument and returns a matrix of the shape of `x` when `x` is one.
 */
export function filterTransform<Options = undefined>(
  name: string,
  kernel: (b: Vec, a: Vec, x: Vec, opts?: Options) => number[],
  optionalOptions = false
) {
  const values = (input: FilterInput) =>
    matrixVector(input) ? (vectorMatrixEntries(name, input) as number[]) : input;
  const run = (b: FilterInput, a: FilterInput, x: FilterInput, opts?: Options) => {
    const filtered = kernel(values(b), values(a), values(x), opts);
    return matrixVector(x) ? vectorResult(x, filtered) : filtered;
  };
  const signatures: Record<string, typeof run> = { 'any, any, any': run };
  // A filter with an options object also accepts it as an optional fourth argument.
  if (optionalOptions) signatures['any, any, any, Object | undefined'] = run;
  return mathTyped(name, signatures) as {
    (b: FilterInput, a: FilterInput, x: Vec, opts?: Options): number[];
    (b: FilterInput, a: FilterInput, x: VectorMatrix, opts?: Options): OutputMatrix;
  };
}

/** Normalized sinc of one number: sin(pi x) / (pi x), with sinc(0) = 1 (numpy.sinc). */
export const sincScalar = (x: number): number =>
  x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);

/**
 * Normalized sinc function `sin(pi x) / (pi x)`, with `sinc(0) = 1`, as `numpy.sinc`.
 *
 * A number returns a number. An array, nested array, typed array or Matrix is mapped
 * element-wise and keeps its shape.
 *
 * @param x - Number, array or Matrix
 * @returns sinc(x), element-wise for array and Matrix input
 *
 * @example
 * sinc(0.5); // 0.6366197723675814
 * sinc([-1.5, 0, 0.5]); // [-0.2122065907891938, 1, 0.6366197723675814]
 */
export function sinc(x: number): number;
export function sinc(x: number[]): number[];
export function sinc(x: VectorMatrix): OutputMatrix;
export function sinc(x: unknown): unknown;
export function sinc(x: unknown): unknown {
  if (typeof x === 'number') return sincScalar(x);
  if (Array.isArray(x)) return x.map(sinc);
  if (matrixVector(x)) {
    return vectorResult(x, (vectorMatrixEntries('sinc', x) as number[]).map(sincScalar));
  }
  if (ArrayBuffer.isView(x) && !(x instanceof DataView)) {
    return Array.prototype.map.call(x, sincScalar) as number[];
  }
  throw new TypeError(`sinc: expected a number, array or Matrix (got ${typeof x})`);
}

/**
 * FIR lowpass filter coefficients by the windowed-sinc method (Hamming window,
 * normalized to unit DC gain) — `scipy.signal.firwin(numtaps, cutoff)` with the
 * default window. `cutoff` is normalized to Nyquist (1 = Nyquist).
 */
export function firwin(numtaps: number, cutoff: number): number[] {
  if (!Number.isInteger(numtaps) || numtaps < 2)
    throw new Error('firwin: numtaps must be an integer >= 2');
  assertAllocSize('firwin', [numtaps]);
  const M = numtaps - 1;
  const h = new Array<number>(numtaps);
  for (let n = 0; n <= M; n++) {
    const w = 0.54 - 0.46 * Math.cos((2 * Math.PI * n) / M); // Hamming
    h[n] = cutoff * sincScalar(cutoff * (n - M / 2)) * w;
  }
  const s = h.reduce((a, b) => a + b, 0);
  if (Math.abs(s) < 1e-12)
    throw new Error('firwin: degenerate design — taps sum to ~0 (cutoff at/near 0)');
  return h.map((v) => v / s); // scale to unit gain at DC
}

/** Normalize (b, a) by a[0] and zero-pad both to length n = max(len a, len b). */
export function padCoeffs(b: number[], a: number[]): { b: number[]; a: number[]; n: number } {
  const n = Math.max(a.length, b.length);
  const a0 = a[0];
  const bn = Array.from({ length: n }, (_, i) => (i < b.length ? b[i] : 0) / a0);
  const an = Array.from({ length: n }, (_, i) => (i < a.length ? a[i] : 0) / a0);
  return { b: bn, a: an, n };
}

/**
 * Direct-form II transposed filter with optional initial state `zi` (length n−1).
 * Returns the output and the final state — the building block for `lfilter`/`filtfilt`.
 */
export function lfilterState(
  b: number[],
  a: number[],
  x: number[],
  zi?: number[]
): { y: number[]; zf: number[] } {
  const { b: bb, a: aa, n } = padCoeffs(b, a);
  const z = zi ? zi.slice() : new Array<number>(Math.max(n - 1, 0)).fill(0);
  const y = new Array<number>(x.length);
  for (let m = 0; m < x.length; m++) {
    const xm = x[m];
    const ym = bb[0] * xm + (z.length ? z[0] : 0);
    for (let i = 0; i < n - 2; i++) z[i] = bb[i + 1] * xm + z[i + 1] - aa[i + 1] * ym;
    if (n >= 2) z[n - 2] = bb[n - 1] * xm - aa[n - 1] * ym;
    y[m] = ym;
  }
  return { y, zf: z };
}

/** Result of {@link lfilter} when initial filter state `zi` is supplied. */
export interface LfilterStateResult {
  /** Filtered output samples. */
  y: number[];
  /** Final filter delay state of length `max(a.length, b.length) - 1`. */
  zf: number[];
}

/** Options object form for the fourth argument of {@link lfilter}. */
export interface LfilterOptions {
  /** Initial filter delay state of length `max(a.length, b.length) - 1` (see {@link lfilterZi}). */
  zi?: FilterInput;
}

function lfilterExtractVec(input: FilterInput): Vec {
  return matrixVector(input) ? (vectorMatrixEntries('lfilter', input) as number[]) : input;
}

function lfilterRun(
  b: FilterInput,
  a: FilterInput,
  x: FilterInput,
  ziOrOpts?: FilterInput | LfilterOptions
): number[] | OutputMatrix | LfilterStateResult | { y: OutputMatrix; zf: number[] } {
  const bb = numberVector('lfilter', lfilterExtractVec(b));
  const aa = numberVector('lfilter', lfilterExtractVec(a));
  const xx = numberVector('lfilter', lfilterExtractVec(x));
  if (aa.length === 0 || aa[0] === 0) {
    throw new RangeError('lfilter: denominator a must be non-empty with a[0] !== 0');
  }
  if (ziOrOpts === undefined) {
    const y = lfilterState(bb, aa, xx).y;
    return matrixVector(x) ? vectorResult(x, y) : y;
  }

  let ziInput: FilterInput | undefined;
  if (
    typeof ziOrOpts === 'object' &&
    ziOrOpts !== null &&
    !Array.isArray(ziOrOpts) &&
    !ArrayBuffer.isView(ziOrOpts) &&
    !matrixVector(ziOrOpts) &&
    'zi' in ziOrOpts
  ) {
    ziInput = ziOrOpts.zi;
    if (ziInput === undefined) {
      const y = lfilterState(bb, aa, xx).y;
      return matrixVector(x) ? vectorResult(x, y) : y;
    }
  } else {
    ziInput = ziOrOpts as FilterInput;
  }

  const ziVec = numberVector('lfilter', lfilterExtractVec(ziInput));
  const expectedLen = Math.max(aa.length, bb.length) - 1;
  if (ziVec.length !== expectedLen) {
    throw new RangeError(
      `lfilter: zi must have length max(len(a), len(b)) - 1 = ${expectedLen} (got ${ziVec.length})`
    );
  }
  const { y, zf } = lfilterState(bb, aa, xx, ziVec);
  return matrixVector(x) ? { y: vectorResult(x, y), zf } : { y, zf };
}

/**
 * Apply an IIR/FIR filter with coefficients `b` (numerator), `a` (denominator) to
 * `x` (direct form II transposed). `a[0]` normalizes. Matches `scipy.signal.lfilter`.
 *
 * When the optional 4th argument `zi` (or `{ zi }`) is provided, returns `{ y, zf }`
 * with the final filter state `zf` for streaming continuity (matching `scipy.signal.lfilter(b, a, x, zi=zi)`).
 * Without `zi`, returns the filtered signal `y` directly.
 *
 * @param b - Numerator filter coefficients
 * @param a - Denominator filter coefficients (`a[0] !== 0`)
 * @param x - Input signal vector
 * @param ziOrOpts - Optional initial delay state `zi` (length `max(a.length, b.length) - 1`) or `{ zi }`
 * @returns Filtered signal `y`, or `{ y, zf }` when `zi` is supplied
 */
export const lfilter = /* @__PURE__ */ mathTyped('lfilter', {
  'any, any, any': lfilterRun,
  'any, any, any, any': lfilterRun,
}) as {
  (b: FilterInput, a: FilterInput, x: Vec): number[];
  (b: FilterInput, a: FilterInput, x: VectorMatrix): OutputMatrix;
  (b: FilterInput, a: FilterInput, x: Vec, zi: FilterInput | LfilterOptions): LfilterStateResult;
  (
    b: FilterInput,
    a: FilterInput,
    x: VectorMatrix,
    zi: FilterInput | LfilterOptions
  ): { y: OutputMatrix; zf: number[] };
};

// --- IIR design shared plumbing (zpk analog prototype → frequency transform →
// bilinear → transfer function). Reused by butter here and by cheby1/cheby2/ellip
// in signal/filters/iir-design.ts. -------------------------------------------

export const cAdd = (p: Complex, q: Complex): Complex => p.add(q);
export const cSub = (p: Complex, q: Complex): Complex => p.sub(q);
export const cMul = (p: Complex, q: Complex): Complex => p.multiply(q);
export const cDiv = (p: Complex, q: Complex): Complex => p.divide(q);
/** Scale a Complex by a real number (`Complex.mul` only accepts `Scalar`, not `number`). */
export const cScale = (p: Complex, s: number): Complex => cMul(p, new Complex(s, 0));

/**
 * Product of two real polynomials as coefficient arrays. The result has the coefficient order
 * of the inputs.
 *
 * @param p - The coefficients of the first polynomial.
 * @param q - The coefficients of the second polynomial.
 * @returns The `p.length + q.length - 1` coefficients of the product.
 *
 * @example
 * ```ts
 * realPolyMul([1, 1], [1, -1]); // [1, 0, -1]
 * ```
 */
export function realPolyMul(p: readonly number[], q: readonly number[]): number[] {
  const res = new Array<number>(p.length + q.length - 1).fill(0);
  for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) res[i + j] += p[i] * q[j];
  return res;
}

/** Real polynomial coefficients (highest degree first) of ∏(x − rₖ). */
export function polyFromRoots(roots: Complex[]): number[] {
  let c: Complex[] = [new Complex(1, 0)];
  for (const r of roots) {
    const next: Complex[] = Array.from({ length: c.length + 1 }, () => new Complex(0, 0));
    for (let i = 0; i < c.length; i++) {
      next[i] = cAdd(next[i], c[i]);
      next[i + 1] = cSub(next[i + 1], cMul(c[i], r));
    }
    c = next;
  }
  return c.map((z) => z.re); // imaginary parts cancel for conjugate-symmetric root sets
}

/** Analog lowpass prototype: zeros, poles, gain (cutoff normalized to 1 rad/s). */
export interface AnalogProto {
  z: Complex[];
  p: Complex[];
  k: number;
}

/** Filter band type: lowpass, highpass, bandpass or bandstop. */
export type FilterBtype = 'low' | 'high' | 'bandpass' | 'bandstop';

function relativeDegree(z: Complex[], p: Complex[]): number {
  const degree = p.length - z.length;
  if (degree < 0) throw new Error('Improper transfer function: fewer poles than zeros');
  return degree;
}

/** s → s/wo (scipy `lp2lp_zpk`). */
function lp2lpZpk(z: Complex[], p: Complex[], k: number, wo: number): AnalogProto {
  const degree = relativeDegree(z, p);
  return {
    z: z.map((zv) => cScale(zv, wo)),
    p: p.map((pv) => cScale(pv, wo)),
    k: k * Math.pow(wo, degree),
  };
}

/** Product of `term(r)` over the roots `r` of `roots`, starting from 1. */
function productOf(roots: Complex[], term: (r: Complex) => Complex): Complex {
  let prod = new Complex(1, 0);
  for (const r of roots) prod = cMul(prod, term(r));
  return prod;
}

/** s → wo/s (scipy `lp2hp_zpk`). */
function lp2hpZpk(z: Complex[], p: Complex[], k: number, wo: number): AnalogProto {
  const degree = relativeDegree(z, p);
  const woC = new Complex(wo, 0);
  const zHp = z.map((zv) => cDiv(woC, zv));
  for (let i = 0; i < degree; i++) zHp.push(new Complex(0, 0));
  const prodZ = productOf(z, (zv) => zv.negate());
  const prodP = productOf(p, (pv) => pv.negate());
  return { z: zHp, p: p.map((pv) => cDiv(woC, pv)), k: k * cDiv(prodZ, prodP).re };
}

/**
 * Lowpass-to-band quadratic root map shared by bandpass and bandstop transforms.
 * Each input root r yields r ± sqrt(r² − wo²); `sqrt` is evaluated twice per root
 * to preserve the legacy rounding order.
 *
 * @param mapped - Prototype roots after the band-specific real scaling (lp or hp)
 * @param wo2 - Squared center frequency ω₀² as a complex on the real axis
 */
function bandQuadraticRoots(mapped: Complex[], wo2: Complex): Complex[] {
  const plus = mapped.map((r) => cAdd(r, cSub(cMul(r, r), wo2).sqrt()));
  const minus = mapped.map((r) => cSub(r, cSub(cMul(r, r), wo2).sqrt()));
  return plus.concat(minus);
}

/** s → (s² + wo²)/(s·bw) (scipy `lp2bp_zpk`, "wideband" transform). */
function lp2bpZpk(z: Complex[], p: Complex[], k: number, wo: number, bw: number): AnalogProto {
  const degree = relativeDegree(z, p);
  const wo2 = new Complex(wo * wo, 0);
  const shift = (roots: Complex[]): Complex[] =>
    bandQuadraticRoots(
      roots.map((r) => cScale(r, bw / 2)),
      wo2
    );
  const zBp = shift(z);
  for (let i = 0; i < degree; i++) zBp.push(new Complex(0, 0));
  return { z: zBp, p: shift(p), k: k * Math.pow(bw, degree) };
}

/** s → (s·bw)/(s² + wo²) (scipy `lp2bs_zpk`, "wideband" transform). */
function lp2bsZpk(z: Complex[], p: Complex[], k: number, wo: number, bw: number): AnalogProto {
  const degree = relativeDegree(z, p);
  const wo2 = new Complex(wo * wo, 0);
  const bw2 = new Complex(bw / 2, 0);
  const shift = (roots: Complex[]): Complex[] =>
    bandQuadraticRoots(
      roots.map((r) => cDiv(bw2, r)),
      wo2
    );
  const zBs = shift(z);
  for (let i = 0; i < degree; i++) zBs.push(new Complex(0, wo));
  for (let i = 0; i < degree; i++) zBs.push(new Complex(0, -wo));
  const prodZ = productOf(z, (zv) => zv.negate());
  const prodP = productOf(p, (pv) => pv.negate());
  return { z: zBs, p: shift(p), k: k * cDiv(prodZ, prodP).re };
}

/** Tustin's bilinear transform of a zpk analog filter (scipy `bilinear_zpk`). */
function bilinearZpk(z: Complex[], p: Complex[], k: number, fs: number): AnalogProto {
  const degree = relativeDegree(z, p);
  const fs2 = new Complex(2 * fs, 0);
  const zZ = z.map((zv) => cDiv(cAdd(fs2, zv), cSub(fs2, zv)));
  for (let i = 0; i < degree; i++) zZ.push(new Complex(-1, 0));
  const prodZ = productOf(z, (zv) => cSub(fs2, zv));
  const prodP = productOf(p, (pv) => cSub(fs2, pv));
  return {
    z: zZ,
    p: p.map((pv) => cDiv(cAdd(fs2, pv), cSub(fs2, pv))),
    k: k * cDiv(prodZ, prodP).re,
  };
}

/** zpk → transfer-function coefficients (scipy `zpk2tf`). */
export function zpkToTf(z: Complex[], p: Complex[], k: number): { b: number[]; a: number[] } {
  return { b: polyFromRoots(z).map((v) => v * k), a: polyFromRoots(p) };
}

function validateWn(Wn: number | readonly number[], btype: FilterBtype): number[] {
  const needsPair = btype === 'bandpass' || btype === 'bandstop';
  const arr = Array.isArray(Wn) ? Wn.slice() : [Wn as number];
  if (needsPair && arr.length !== 2)
    throw new Error(`${btype} filter design requires Wn = [low, high]`);
  if (!needsPair && arr.length !== 1)
    throw new Error(`${btype} filter design requires a scalar Wn`);
  for (const w of arr) {
    if (!(w > 0 && w < 1)) throw new Error('Wn must satisfy 0 < Wn < 1 (normalized to Nyquist)');
  }
  if (needsPair && !(arr[0] < arr[1])) throw new Error('Wn[0] must be less than Wn[1]');
  return arr;
}

/**
 * Canonicalize a filter type name. Accepts the SciPy/MATLAB aliases `lowpass`,
 * `highpass`, `band`, `band stop` and `stop`, and rejects anything else with a
 * TypeError instead of producing NaN coefficients (#1595).
 */
export function normalizeBtype(btype: FilterBtype | string): FilterBtype {
  const key = String(btype)
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
  const aliases: Record<string, FilterBtype> = {
    low: 'low',
    lowpass: 'low',
    high: 'high',
    highpass: 'high',
    bandpass: 'bandpass',
    band: 'bandpass',
    bandstop: 'bandstop',
    stop: 'bandstop',
    bands: 'bandstop',
  };
  const canonical = aliases[key];
  if (canonical === undefined) {
    throw new TypeError(
      `filter design: unknown btype ${JSON.stringify(btype)}; expected 'low', 'high', 'bandpass' or 'bandstop'`
    );
  }
  return canonical;
}

/**
 * Digital IIR filter design pipeline shared by butter/cheby1/cheby2/ellip:
 * pre-warp `Wn` → frequency-transform the analog lowpass prototype (`proto`,
 * cutoff normalized to 1 rad/s) to the requested `btype` → bilinear transform →
 * zpk2tf. Matches `scipy.signal.iirfilter`'s internal pipeline (fs = 2 convention).
 */
export function analogToDigital(
  proto: AnalogProto,
  Wn: number | readonly number[],
  btype: FilterBtype
): { b: number[]; a: number[] } {
  btype = normalizeBtype(btype);
  const WnArr = validateWn(Wn, btype);
  const fs = 2;
  const warped = WnArr.map((w) => 2 * fs * Math.tan((Math.PI * w) / fs));
  let { z, p, k } = proto;
  if (btype === 'low') {
    ({ z, p, k } = lp2lpZpk(z, p, k, warped[0]));
  } else if (btype === 'high') {
    ({ z, p, k } = lp2hpZpk(z, p, k, warped[0]));
  } else {
    const bw = warped[1] - warped[0];
    const wo = Math.sqrt(warped[0] * warped[1]);
    ({ z, p, k } = btype === 'bandpass' ? lp2bpZpk(z, p, k, wo, bw) : lp2bsZpk(z, p, k, wo, bw));
  }
  ({ z, p, k } = bilinearZpk(z, p, k, fs));
  return zpkToTf(z, p, k);
}

/** Analog Butterworth prototype poles (scipy `buttap`): all-pole, no zeros. */
function buttap(N: number): AnalogProto {
  const p: Complex[] = [];
  for (let k = 0; k < N; k++) {
    const m = -N + 1 + 2 * k;
    const theta = (Math.PI * m) / (2 * N);
    p.push(new Complex(-Math.cos(theta), -Math.sin(theta)));
  }
  return { z: [], p, k: 1 };
}

/**
 * Butterworth IIR filter design — returns `{ b, a }` transfer-function coefficients.
 * `N` is the order, `Wn` the cutoff (scalar) or `[low, high]` band edges, normalized
 * to Nyquist (0..1). `btype` defaults to `'low'` (matches the original 2-arg call
 * unchanged). Matches `scipy.signal.butter(N, Wn, btype)`.
 */
export function butter(
  N: number,
  Wn: number | readonly number[],
  btype: FilterBtype = 'low'
): { b: number[]; a: number[] } {
  if (!Number.isInteger(N) || N < 1) throw new Error('butter: order N must be a positive integer');
  assertLoopOrder('butter', 'N', N, 1000);
  return analogToDigital(buttap(N), Wn, btype);
}
