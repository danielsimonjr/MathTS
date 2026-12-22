/**
 * Classical IIR filter prototypes (`cheb1ap`, `cheb2ap`, `ellipap`), digital &
 * analog designers (`cheby1`, `cheby2`, `ellip`), order estimators (`buttord`,
 * `cheb1ord`, `cheb2ord`, `ellipord`), bilinear transform (TF + ZPK + prewarp),
 * and second-order section utilities (`zpk2sos`, `sosfilt`, `sosfiltZi`, `sosfiltState`).
 *
 * Matches `scipy.signal` and MATLAB Signal Processing Toolbox conventions.
 *
 * @packageDocumentation
 */
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { mathTyped, Complex, isComplex } from '@danielsimonjr/mathts-core';
import { lfilter, lfilterState } from './filter-design.js';
import {
  bilinearZpk,
  cDiv,
  cMul,
  cScale,
  designFromAnalogProto,
  parseIirDesignArgs,
  polyAddAsc,
  polyPowAsc,
  realPolyMul as polyMul,
  toComplexRoot,
  trimLeadingZeros,
  validateIirOrder,
  zpk2sosNearest,
  type AnalogProto,
  type BaFilter,
  type ComplexRootInput,
  type FilterBtype,
  type IirDesignOptions,
  type IirDesignResult,
  type ZpkFilter,
} from './filter-transforms.js';
import { ellipticKScalar } from '../../wasm/special/scalars.js';
import {
  jacobiCN,
  jacobiDN,
  jacobiSN,
} from '../../special/integrals-and-elliptic/jacobi-elliptic.js';
import {
  matrixVector,
  vectorResult,
  matrixResult,
  type OutputMatrix,
} from '../../shared/vector-transform.js';
import {
  vectorMatrixEntries,
  type VectorMatrix,
  numberVector,
} from '@danielsimonjr/mathts-matrix/internal';
import { assertLoopOrder } from '../../shared/limits.js';

type Vec = readonly number[] | Float64Array;

/** Options for order estimators (`buttord`, `cheb1ord`, `cheb2ord`, `ellipord`). */
export interface IirOrdOptions {
  /** When `true`, frequencies are analog angular frequencies (rad/s); default `false` (digital). */
  analog?: boolean;
  /** Sampling frequency of the digital system (default normalized `fs = 2`, Nyquist = 1). */
  fs?: number;
}

// ---------------------------------------------------------------------------
// Chebyshev Type I prototype (`cheb1ap`) & filter design (`cheby1`)
// ---------------------------------------------------------------------------

/**
 * Analog lowpass Chebyshev Type I filter prototype of order `N` with `rp` dB
 * passband ripple, matching `scipy.signal.cheb1ap(N, rp)` and MATLAB `cheb1ap`.
 *
 * @param N - Filter order (non-negative integer)
 * @param rp - Passband ripple in dB (positive)
 * @returns `{ z, p, k }` with `z = []`, `N` poles, and gain `k`
 */
export function cheb1ap(N: number, rp: number): ZpkFilter {
  if (typeof N !== 'number') {
    throw new TypeError(`cheb1ap: order N must be a non-negative integer (got ${typeof N})`);
  }
  if (!Number.isInteger(N) || N < 0) {
    throw new RangeError('cheb1ap: order N must be a non-negative integer');
  }
  assertLoopOrder('cheb1ap', 'N', N, 1000);
  if (typeof rp !== 'number' || !Number.isFinite(rp) || !(rp > 0)) {
    throw new RangeError('cheb1ap: rp (passband ripple, dB) must be positive and finite');
  }
  if (N === 0) {
    return { z: [], p: [], k: Math.pow(10, -rp / 20) };
  }
  const eps = Math.sqrt(Math.pow(10, 0.1 * rp) - 1);
  const mu = (1 / N) * Math.asinh(1 / eps);
  const p: Complex[] = [];
  for (let m = -N + 1; m < N; m += 2) {
    const theta = (Math.PI * m) / (2 * N);
    p.push(new Complex(-Math.sinh(mu) * Math.cos(theta), -Math.cosh(mu) * Math.sin(theta)));
  }
  let prod = new Complex(1, 0);
  for (const pv of p) prod = cMul(prod, pv.negate());
  let k = prod.re;
  if (N % 2 === 0) k /= Math.sqrt(1 + eps * eps);
  return { z: [], p, k };
}

/**
 * Chebyshev Type I digital and analog IIR filter design — equiripple in the
 * passband (`rp` dB ripple), matching `scipy.signal.cheby1` and MATLAB `cheby1`.
 *
 * @param N - Filter order (positive integer)
 * @param rp - Maximum passband ripple in dB (positive)
 * @param Wn - Critical frequency (scalar) or `[low, high]` band edges
 * @param btypeOrOpts - Optional band type string, `'s'`, or `{ btype?, analog?, output?, fs? }`
 * @param optsOrDomain - Optional `{ analog?, output?, fs? }` or MATLAB `'s'`/`'z'` flag
 * @returns `{ b, a }` (default), `{ z, p, k }` (`output: 'zpk'`), or `number[][]` (`output: 'sos'`)
 */
export function cheby1(
  N: number,
  rp: number,
  Wn: number | readonly number[],
  btype?: FilterBtype | string,
  opts?: (Omit<IirDesignOptions, 'output'> & { output?: 'ba' }) | 's' | 'z'
): BaFilter;
export function cheby1(
  N: number,
  rp: number,
  Wn: number | readonly number[],
  opts: Omit<IirDesignOptions, 'output'> & { output?: 'ba' }
): BaFilter;
export function cheby1(
  N: number,
  rp: number,
  Wn: number | readonly number[],
  opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function cheby1(
  N: number,
  rp: number,
  Wn: number | readonly number[],
  btype: FilterBtype | string,
  opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function cheby1(
  N: number,
  rp: number,
  Wn: number | readonly number[],
  opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }
): number[][];
export function cheby1(
  N: number,
  rp: number,
  Wn: number | readonly number[],
  btype: FilterBtype | string,
  opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }
): number[][];
export function cheby1(
  N: number,
  rp: number,
  Wn: number | readonly number[],
  btypeOrOpts?: FilterBtype | string | IirDesignOptions,
  optsOrDomain?: IirDesignOptions | 's' | 'z'
): IirDesignResult;
export function cheby1(
  N: number,
  rp: number,
  Wn: number | readonly number[],
  btypeOrOpts?: FilterBtype | string | IirDesignOptions,
  optsOrDomain?: IirDesignOptions | 's' | 'z'
): IirDesignResult {
  validateIirOrder('cheby1', N);
  if (typeof rp !== 'number' || !Number.isFinite(rp) || !(rp > 0)) {
    throw new RangeError('cheby1: rp (passband ripple, dB) must be positive');
  }
  const resolved = parseIirDesignArgs('cheby1', btypeOrOpts, optsOrDomain);
  return designFromAnalogProto('cheby1', cheb1ap(N, rp), Wn, resolved);
}

// ---------------------------------------------------------------------------
// Chebyshev Type II prototype (`cheb2ap`) & filter design (`cheby2`)
// ---------------------------------------------------------------------------

/**
 * Analog lowpass Chebyshev Type II filter prototype of order `N` with `rs` dB
 * stopband attenuation, matching `scipy.signal.cheb2ap(N, rs)` and MATLAB `cheb2ap`.
 *
 * @param N - Filter order (non-negative integer)
 * @param rs - Stopband attenuation in dB (positive)
 * @returns `{ z, p, k }`
 */
export function cheb2ap(N: number, rs: number): ZpkFilter {
  if (typeof N !== 'number') {
    throw new TypeError(`cheb2ap: order N must be a non-negative integer (got ${typeof N})`);
  }
  if (!Number.isInteger(N) || N < 0) {
    throw new RangeError('cheb2ap: order N must be a non-negative integer');
  }
  assertLoopOrder('cheb2ap', 'N', N, 1000);
  if (typeof rs !== 'number' || !Number.isFinite(rs) || !(rs > 0)) {
    throw new RangeError('cheb2ap: rs (stopband attenuation, dB) must be positive and finite');
  }
  if (N === 0) return { z: [], p: [], k: 1 };

  const de = 1 / Math.sqrt(Math.pow(10, 0.1 * rs) - 1);
  const mu = Math.asinh(1 / de) / N;

  const mVals: number[] = [];
  if (N % 2) {
    for (let m = -N + 1; m < 0; m += 2) mVals.push(m);
    for (let m = 2; m < N; m += 2) mVals.push(m);
  } else {
    for (let m = -N + 1; m < N; m += 2) mVals.push(m);
  }
  const z: Complex[] = mVals.map((m) => new Complex(0, 1 / Math.sin((m * Math.PI) / (2 * N))));

  const p: Complex[] = [];
  for (let m = -N + 1; m < N; m += 2) {
    const theta = (Math.PI * m) / (2 * N);
    const s = new Complex(Math.sinh(mu) * Math.cos(theta), Math.cosh(mu) * Math.sin(theta));
    p.push(cDiv(new Complex(1, 0), s).negate());
  }

  let prodP = new Complex(1, 0);
  for (const pv of p) prodP = cMul(prodP, pv.negate());
  let prodZ = new Complex(1, 0);
  for (const zv of z) prodZ = cMul(prodZ, zv.negate());
  const k = cDiv(prodP, prodZ).re;
  return { z, p, k };
}

/**
 * Chebyshev Type II digital and analog IIR filter design — equiripple in the
 * stopband (`rs` dB attenuation), monotone passband. Matches `scipy.signal.cheby2`
 * and MATLAB `cheby2`.
 *
 * @param N - Filter order (positive integer)
 * @param rs - Minimum stopband attenuation in dB (positive)
 * @param Wn - Stopband edge frequency (scalar) or `[low, high]` band edges
 * @param btypeOrOpts - Optional band type string, `'s'`, or `{ btype?, analog?, output?, fs? }`
 * @param optsOrDomain - Optional `{ analog?, output?, fs? }` or MATLAB `'s'`/`'z'` flag
 * @returns `{ b, a }` (default), `{ z, p, k }` (`output: 'zpk'`), or `number[][]` (`output: 'sos'`)
 */
export function cheby2(
  N: number,
  rs: number,
  Wn: number | readonly number[],
  btype?: FilterBtype | string,
  opts?: (Omit<IirDesignOptions, 'output'> & { output?: 'ba' }) | 's' | 'z'
): BaFilter;
export function cheby2(
  N: number,
  rs: number,
  Wn: number | readonly number[],
  opts: Omit<IirDesignOptions, 'output'> & { output?: 'ba' }
): BaFilter;
export function cheby2(
  N: number,
  rs: number,
  Wn: number | readonly number[],
  opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function cheby2(
  N: number,
  rs: number,
  Wn: number | readonly number[],
  btype: FilterBtype | string,
  opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function cheby2(
  N: number,
  rs: number,
  Wn: number | readonly number[],
  opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }
): number[][];
export function cheby2(
  N: number,
  rs: number,
  Wn: number | readonly number[],
  btype: FilterBtype | string,
  opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }
): number[][];
export function cheby2(
  N: number,
  rs: number,
  Wn: number | readonly number[],
  btypeOrOpts?: FilterBtype | string | IirDesignOptions,
  optsOrDomain?: IirDesignOptions | 's' | 'z'
): IirDesignResult;
export function cheby2(
  N: number,
  rs: number,
  Wn: number | readonly number[],
  btypeOrOpts?: FilterBtype | string | IirDesignOptions,
  optsOrDomain?: IirDesignOptions | 's' | 'z'
): IirDesignResult {
  validateIirOrder('cheby2', N);
  if (typeof rs !== 'number' || !Number.isFinite(rs) || !(rs > 0)) {
    throw new RangeError('cheby2: rs (stopband attenuation, dB) must be positive');
  }
  const resolved = parseIirDesignArgs('cheby2', btypeOrOpts, optsOrDomain);
  return designFromAnalogProto('cheby2', cheb2ap(N, rs), Wn, resolved);
}

// ---------------------------------------------------------------------------
// Elliptic (Cauer) prototype (`ellipap`) & filter design (`ellip`)
// ---------------------------------------------------------------------------

const ELLIPDEG_MMAX = 7;

/** Complete elliptic integral `K(1 - m)` accurate for tiny `m` (avoids catastrophic cancellation). */
function ellipKm1(m: number): number {
  if (m <= 0) return Infinity;
  if (m < 1e-12) {
    // Asymptotic expansion K(1 - m) = 0.5 * ln(16 / m) + O(m ln(1/m)).
    const l = Math.log(16 / m);
    return 0.5 * l + 0.125 * m * (l - 2);
  }
  return ellipticKScalar(1 - m);
}

/** Solve `N * K(m)/K'(m) = K(m1)/K'(m1)` for `m` via theta-function nome expansion. */
function ellipdeg(N: number, m1: number): number {
  const K1 = ellipticKScalar(m1);
  const K1p = ellipKm1(m1);
  const q1 = Math.exp((-Math.PI * K1p) / K1);
  const q = Math.pow(q1, 1 / N);
  let num = 0;
  for (let i = 0; i <= ELLIPDEG_MMAX; i++) num += Math.pow(q, i * (i + 1));
  let den = 1;
  for (let i = 1; i <= ELLIPDEG_MMAX + 1; i++) den += 2 * Math.pow(q, i * i);
  return 16 * q * Math.pow(num / den, 4);
}

function complementReal(kx: number): number {
  return Math.sqrt((1 - kx) * (1 + kx));
}

function complementComplex(kx: Complex): Complex {
  const one = new Complex(1, 0);
  return one.sub(kx).mul(one.add(kx)).sqrt();
}

const ARC_JAC_SN_MAX_ITER = 100;

function arcJacSn(w: Complex, m: number): Complex {
  const k = Math.sqrt(m);
  if (k > 1) throw new RangeError('arcJacSn: modulus out of range');
  if (k === 1) return w.atanh();

  const ks: number[] = [k];
  let niter = 0;
  while (ks[ks.length - 1] !== 0) {
    const kCur = ks[ks.length - 1];
    const kp = complementReal(kCur);
    const next = (1 - kp) / (1 + kp);
    ks.push(next);
    niter++;
    if (niter > ARC_JAC_SN_MAX_ITER) {
      throw new NumericError({
        reason: 'convergence',
        fn: 'ellip',
        message: 'arcJacSn: Landen transformation did not converge',
      });
    }
    if (next < 1e-18) {
      ks[ks.length - 1] = 0;
      break;
    }
  }
  let K = 1;
  for (let i = 1; i < ks.length; i++) K *= 1 + ks[i];
  K *= Math.PI / 2;

  let wn = w;
  for (let i = 0; i < ks.length - 1; i++) {
    const knext = ks[i + 1];
    const comp = complementComplex(cScale(wn, ks[i]));
    wn = cDiv(cScale(wn, 2), cMul(new Complex(1 + knext, 0), new Complex(1, 0).add(comp)));
  }
  return cScale(cScale(wn.asin(), 2 / Math.PI), K);
}

function arcJacSc1(w: number, m: number): number {
  const z = arcJacSn(new Complex(0, w), m);
  if (Math.abs(z.re) > 1e-9) {
    throw new NumericError({
      reason: 'convergence',
      fn: 'ellip',
      message: 'ellip: elliptic filter design failed to converge (arcJacSc1)',
    });
  }
  return z.im;
}

/**
 * Analog lowpass elliptic (Cauer) filter prototype of order `N` with `rp` dB
 * passband ripple and `rs` dB stopband attenuation, matching `scipy.signal.ellipap`
 * and MATLAB `ellipap`.
 *
 * @param N - Filter order (non-negative integer)
 * @param rp - Passband ripple in dB (positive)
 * @param rs - Stopband attenuation in dB (positive)
 * @returns `{ z, p, k }`
 */
export function ellipap(N: number, rp: number, rs: number): ZpkFilter {
  if (typeof N !== 'number') {
    throw new TypeError(`ellipap: order N must be a non-negative integer (got ${typeof N})`);
  }
  if (!Number.isInteger(N) || N < 0) {
    throw new RangeError('ellipap: order N must be a non-negative integer');
  }
  assertLoopOrder('ellipap', 'N', N, 1000);
  if (typeof rp !== 'number' || !Number.isFinite(rp) || !(rp > 0)) {
    throw new RangeError('ellipap: rp (passband ripple, dB) must be positive and finite');
  }
  if (typeof rs !== 'number' || !Number.isFinite(rs) || !(rs > 0)) {
    throw new RangeError('ellipap: rs (stopband attenuation, dB) must be positive and finite');
  }
  if (N === 0) {
    return { z: [], p: [], k: Math.pow(10, -rp / 20) };
  }
  if (N === 1) {
    const p = -Math.sqrt(1 / (Math.pow(10, 0.1 * rp) - 1));
    return { z: [], p: [new Complex(p, 0)], k: -p };
  }
  const epsSq = Math.pow(10, 0.1 * rp) - 1;
  const eps = Math.sqrt(epsSq);
  const ck1Sq = epsSq / (Math.pow(10, 0.1 * rs) - 1);
  if (ck1Sq <= 0 || ck1Sq >= 1) {
    throw new RangeError('ellipap: cannot design a filter with the given rp/rs (require rs > rp)');
  }

  const val0 = ellipticKScalar(ck1Sq);
  const m = ellipdeg(N, ck1Sq);
  const capk = ellipticKScalar(m);

  const j: number[] = [];
  for (let v = 1 - (N % 2); v < N; v += 2) j.push(v);

  const EPSILON = 2e-16;
  const s: number[] = [];
  const c: number[] = [];
  const d: number[] = [];
  for (const jv of j) {
    const u = (jv * capk) / N;
    s.push(jacobiSN(u, m));
    c.push(jacobiCN(u, m));
    d.push(jacobiDN(u, m));
  }

  const zHalf: Complex[] = [];
  for (let i = 0; i < j.length; i++) {
    if (Math.abs(s[i]) > EPSILON) zHalf.push(new Complex(0, 1 / (Math.sqrt(m) * s[i])));
  }
  const zFull = zHalf.concat(zHalf.map((zv) => new Complex(zv.re, -zv.im)));

  const rr = arcJacSc1(1 / eps, ck1Sq);
  const v0 = (capk * rr) / (N * val0);
  const sv = jacobiSN(v0, 1 - m);
  const cv = jacobiCN(v0, 1 - m);
  const dv = jacobiDN(v0, 1 - m);

  const pHalf: Complex[] = [];
  for (let i = 0; i < j.length; i++) {
    const num = new Complex(c[i] * d[i] * sv * cv, s[i] * dv).negate();
    const den = 1 - Math.pow(d[i] * sv, 2);
    pHalf.push(new Complex(num.re / den, num.im / den));
  }

  let pFull: Complex[];
  if (N % 2) {
    const sumP2 = pHalf.reduce((acc, pv) => acc + pv.re * pv.re + pv.im * pv.im, 0);
    const thresh = EPSILON * Math.sqrt(sumP2);
    const newp = pHalf.filter((pv) => Math.abs(pv.im) > thresh);
    pFull = pHalf.concat(newp.map((pv) => new Complex(pv.re, -pv.im)));
  } else {
    pFull = pHalf.concat(pHalf.map((pv) => new Complex(pv.re, -pv.im)));
  }

  let prodP = new Complex(1, 0);
  for (const pv of pFull) prodP = cMul(prodP, pv.negate());
  let prodZ = new Complex(1, 0);
  for (const zv of zFull) prodZ = cMul(prodZ, zv.negate());
  let k = cDiv(prodP, prodZ).re;
  if (N % 2 === 0) k /= Math.sqrt(1 + epsSq);

  return { z: zFull, p: pFull, k };
}

/**
 * Elliptic (Cauer) digital and analog IIR filter design — equiripple in both
 * passband (`rp` dB) and stopband (`rs` dB). Matches `scipy.signal.ellip` and
 * MATLAB `ellip`.
 *
 * @param N - Filter order (positive integer)
 * @param rp - Maximum passband ripple in dB (positive)
 * @param rs - Minimum stopband attenuation in dB (positive)
 * @param Wn - Passband edge frequency (scalar) or `[low, high]` band edges
 * @param btypeOrOpts - Optional band type string, `'s'`, or `{ btype?, analog?, output?, fs? }`
 * @param optsOrDomain - Optional `{ analog?, output?, fs? }` or MATLAB `'s'`/`'z'` flag
 * @returns `{ b, a }` (default), `{ z, p, k }` (`output: 'zpk'`), or `number[][]` (`output: 'sos'`)
 */
export function ellip(
  N: number,
  rp: number,
  rs: number,
  Wn: number | readonly number[],
  btype?: FilterBtype | string,
  opts?: (Omit<IirDesignOptions, 'output'> & { output?: 'ba' }) | 's' | 'z'
): BaFilter;
export function ellip(
  N: number,
  rp: number,
  rs: number,
  Wn: number | readonly number[],
  opts: Omit<IirDesignOptions, 'output'> & { output?: 'ba' }
): BaFilter;
export function ellip(
  N: number,
  rp: number,
  rs: number,
  Wn: number | readonly number[],
  opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function ellip(
  N: number,
  rp: number,
  rs: number,
  Wn: number | readonly number[],
  btype: FilterBtype | string,
  opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function ellip(
  N: number,
  rp: number,
  rs: number,
  Wn: number | readonly number[],
  opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }
): number[][];
export function ellip(
  N: number,
  rp: number,
  rs: number,
  Wn: number | readonly number[],
  btype: FilterBtype | string,
  opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }
): number[][];
export function ellip(
  N: number,
  rp: number,
  rs: number,
  Wn: number | readonly number[],
  btypeOrOpts?: FilterBtype | string | IirDesignOptions,
  optsOrDomain?: IirDesignOptions | 's' | 'z'
): IirDesignResult;
export function ellip(
  N: number,
  rp: number,
  rs: number,
  Wn: number | readonly number[],
  btypeOrOpts?: FilterBtype | string | IirDesignOptions,
  optsOrDomain?: IirDesignOptions | 's' | 'z'
): IirDesignResult {
  validateIirOrder('ellip', N);
  if (typeof rp !== 'number' || !Number.isFinite(rp) || !(rp > 0)) {
    throw new RangeError('ellip: rp (passband ripple, dB) must be positive');
  }
  if (typeof rs !== 'number' || !Number.isFinite(rs) || !(rs > 0)) {
    throw new RangeError('ellip: rs (stopband attenuation, dB) must be positive');
  }
  const resolved = parseIirDesignArgs('ellip', btypeOrOpts, optsOrDomain);
  return designFromAnalogProto('ellip', ellipap(N, rp, rs), Wn, resolved);
}

// ---------------------------------------------------------------------------
// Bilinear (Tustin) transform — TF + ZPK + MATLAB prewarping `fp`
// ---------------------------------------------------------------------------

/** Options for {@link bilinear}. */
export interface BilinearOptions {
  /** Prewarping frequency `fp` in Hz (`0 < fp < fs / 2`), matching MATLAB `bilinear(..., fp)`. */
  fp?: number;
}

function bilinearTf(
  bIn: Vec | VectorMatrix,
  aIn: Vec | VectorMatrix,
  fs: number,
  fp?: number
): BaFilter {
  if (!(fs > 0) || !Number.isFinite(fs)) {
    throw new RangeError(`bilinear: fs must be positive and finite (got ${fs})`);
  }
  let kappa = 2 * fs;
  if (fp !== undefined) {
    if (typeof fp !== 'number' || !Number.isFinite(fp) || !(fp > 0 && fp < fs / 2)) {
      throw new RangeError(`bilinear: prewarp frequency fp must satisfy 0 < fp < fs/2 (got ${fp})`);
    }
    kappa = (2 * Math.PI * fp) / Math.tan((Math.PI * fp) / fs);
  }
  const bTrim = trimLeadingZeros(
    numberVector('bilinear', matrixVector(bIn) ? vectorMatrixEntries('bilinear', bIn) : bIn)
  );
  const aTrim = trimLeadingZeros(
    numberVector('bilinear', matrixVector(aIn) ? vectorMatrixEntries('bilinear', aIn) : aIn)
  );
  if (aTrim.length === 0 || aTrim[0] === 0) {
    throw new RangeError('bilinear: denominator a must be non-empty with non-zero leading term');
  }
  const Q = bTrim.length - 1;
  const P = aTrim.length - 1;
  const N = Math.max(P, Q);
  const zp1 = [1, 1]; // (z + 1)
  const zm1 = [-kappa, kappa]; // kappa * (z - 1)

  let numerator: number[] = [0];
  for (let q = 0; q <= Q; q++) {
    const bq = bTrim[Q - q];
    numerator = polyAddAsc(
      numerator,
      polyMul(polyPowAsc(zp1, N - q), polyPowAsc(zm1, q)).map((v) => v * bq)
    );
  }
  let denominator: number[] = [0];
  for (let p = 0; p <= P; p++) {
    const ap = aTrim[P - p];
    denominator = polyAddAsc(
      denominator,
      polyMul(polyPowAsc(zp1, N - p), polyPowAsc(zm1, p)).map((v) => v * ap)
    );
  }
  const bDesc = numerator.slice().reverse();
  const aDesc = denominator.slice().reverse();
  const a0 = aDesc[0];
  return { b: bDesc.map((v) => v / a0), a: aDesc.map((v) => v / a0) };
}

function isComplexRootArray(x: unknown): boolean {
  if (!Array.isArray(x)) return false;
  return x.some((v) => isComplex(v) || (typeof v === 'object' && v !== null && 're' in v));
}

function isZpkProtoObj(
  x: unknown
): x is { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number } {
  return (
    typeof x === 'object' && x !== null && !Array.isArray(x) && 'z' in x && 'p' in x && 'k' in x
  );
}

function bilinearDispatch(
  arg1: unknown,
  arg2: unknown,
  arg3?: unknown,
  arg4?: unknown,
  arg5?: unknown
): BaFilter | ZpkFilter {
  // Form 1: bilinear({ z, p, k }, fs, fp?)
  if (isZpkProtoObj(arg1)) {
    const fs = arg2 as number;
    const fp =
      typeof arg3 === 'object' && arg3 !== null && 'fp' in arg3
        ? (arg3 as BilinearOptions).fp
        : (arg3 as number | undefined);
    return bilinearZpk(
      arg1.z.map((v) => toComplexRoot(v, 'bilinear')),
      arg1.p.map((v) => toComplexRoot(v, 'bilinear')),
      arg1.k,
      fs,
      fp
    );
  }
  // Form 2: bilinear(z, p, k, fs, fp) (5 args)
  if (arg5 !== undefined) {
    const z = (arg1 as readonly ComplexRootInput[]).map((v) => toComplexRoot(v, 'bilinear'));
    const p = (arg2 as readonly ComplexRootInput[]).map((v) => toComplexRoot(v, 'bilinear'));
    return bilinearZpk(z, p, arg3 as number, arg4 as number, arg5 as number);
  }
  // Form 3: 4 args
  if (arg4 !== undefined) {
    // bilinear(b, a, fs, { fp })
    if (typeof arg4 === 'object' && arg4 !== null && 'fp' in arg4) {
      return bilinearTf(
        arg1 as Vec | VectorMatrix,
        arg2 as Vec | VectorMatrix,
        arg3 as number,
        (arg4 as BilinearOptions).fp
      );
    }
    // bilinear(z, p, k, fs) when z is empty or roots are Complex / { re, im }
    if (
      (Array.isArray(arg1) && arg1.length === 0) ||
      isComplexRootArray(arg1) ||
      isComplexRootArray(arg2)
    ) {
      const z = (arg1 as readonly ComplexRootInput[]).map((v) => toComplexRoot(v, 'bilinear'));
      const p = (arg2 as readonly ComplexRootInput[]).map((v) => toComplexRoot(v, 'bilinear'));
      return bilinearZpk(z, p, arg3 as number, arg4 as number);
    }
    // Otherwise MATLAB prewarped TF form: bilinear(b, a, fs, fp)
    return bilinearTf(
      arg1 as Vec | VectorMatrix,
      arg2 as Vec | VectorMatrix,
      arg3 as number,
      arg4 as number
    );
  }
  // Form 4: bilinear(b, a, fs) (3 args, classic SciPy/MathTS)
  return bilinearTf(arg1 as Vec | VectorMatrix, arg2 as Vec | VectorMatrix, arg3 as number);
}

/**
 * Analog-to-digital bilinear (Tustin) transform, matching `scipy.signal.bilinear`,
 * `scipy.signal.bilinear_zpk`, and MATLAB `bilinear`.
 *
 * Supported call forms:
 * - `bilinear(b, a, fs)` — transfer function transform (`s = 2 fs (z - 1) / (z + 1)`)
 * - `bilinear(b, a, fs, fp)` or `bilinear(b, a, fs, { fp })` — with MATLAB frequency prewarping at `fp` Hz
 * - `bilinear({ z, p, k }, fs, fp?)` — zero-pole-gain form with optional prewarping
 * - `bilinear(z, p, k, fs, fp?)` — positional ZPK form (5 args, or 4 args with empty/complex roots)
 */
export const bilinear = /* @__PURE__ */ mathTyped('bilinear', {
  'Object, number': bilinearDispatch,
  'Object, number, number | Object': bilinearDispatch,
  'any, any, number': bilinearDispatch,
  'any, any, number, number | Object': bilinearDispatch,
  'any, any, number, number, number': bilinearDispatch,
}) as {
  (
    b: Vec | VectorMatrix,
    a: Vec | VectorMatrix,
    fs: number,
    fpOrOpts?: number | BilinearOptions
  ): BaFilter;
  (
    proto: { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number },
    fs: number,
    fpOrOpts?: number | BilinearOptions
  ): ZpkFilter;
  (
    z: readonly ComplexRootInput[],
    p: readonly ComplexRootInput[],
    k: number,
    fs: number,
    fp: number
  ): ZpkFilter;
  (
    z: readonly ComplexRootInput[],
    p: readonly ComplexRootInput[],
    k: number,
    fs: number
  ): ZpkFilter;
};

// ---------------------------------------------------------------------------
// Minimum-order estimators: `buttord`, `cheb1ord`, `cheb2ord`, `ellipord`
// ---------------------------------------------------------------------------

type OrdFamily = 'butter' | 'cheby1' | 'cheby2' | 'ellip';

function bandStopObjective(
  wp: number,
  ind: number,
  passb: readonly [number, number],
  stopb: readonly [number, number],
  gpass: number,
  gstop: number,
  family: OrdFamily
): number {
  const passbC: [number, number] = [passb[0], passb[1]];
  passbC[ind] = wp;
  const nat0 = (stopb[0] * (passbC[0] - passbC[1])) / (stopb[0] * stopb[0] - passbC[0] * passbC[1]);
  const nat1 = (stopb[1] * (passbC[0] - passbC[1])) / (stopb[1] * stopb[1] - passbC[0] * passbC[1]);
  const nat = Math.min(Math.abs(nat0), Math.abs(nat1));
  const GSTOP = Math.pow(10, 0.1 * Math.abs(gstop));
  const GPASS = Math.pow(10, 0.1 * Math.abs(gpass));
  if (family === 'butter') {
    return Math.log10((GSTOP - 1.0) / (GPASS - 1.0)) / (2 * Math.log10(nat));
  }
  if (family === 'cheby1' || family === 'cheby2') {
    return Math.acosh(Math.sqrt((GSTOP - 1.0) / (GPASS - 1.0))) / Math.acosh(nat);
  }
  // Elliptic band-stop objective: K(k^2) * K'(k1^2) / (K'(k^2) * K(k1^2)).
  const k = 1 / nat;
  const k1 = Math.sqrt((GPASS - 1.0) / (GSTOP - 1.0));
  const kSq = k * k;
  const k1Sq = k1 * k1;
  return (ellipticKScalar(kSq) * ellipKm1(k1Sq)) / (ellipKm1(kSq) * ellipticKScalar(k1Sq));
}

/**
 * Bounded scalar minimizer (Brent's method with golden-section fallback,
 * `xatol = 1e-5`, `maxfun = 500`), matching `scipy.optimize.fminbound`.
 */
function fminbound(f: (x: number) => number, x1: number, x2: number): number {
  const xatol = 1e-5;
  const maxfun = 500;
  const sqrtEps = Math.sqrt(2.2e-16);
  const goldenMean = 0.5 * (3.0 - Math.sqrt(5.0));
  const sign = (v: number): number => (v > 0 ? 1 : v < 0 ? -1 : 0);

  let a = x1;
  let b = x2;
  let fulc = a + goldenMean * (b - a);
  let nfc = fulc;
  let xf = fulc;
  let rat = 0.0;
  let e = 0.0;
  let x = xf;
  let fx = f(x);
  let num = 1;
  let fu: number;

  let ffulc = fx;
  let fnfc = fx;
  let xm = 0.5 * (a + b);
  let tol1 = sqrtEps * Math.abs(xf) + xatol / 3.0;
  let tol2 = 2.0 * tol1;

  while (Math.abs(xf - xm) > tol2 - 0.5 * (b - a)) {
    let golden = true;
    if (Math.abs(e) > tol1) {
      golden = false;
      let r = (xf - nfc) * (fx - ffulc);
      let q = (xf - fulc) * (fx - fnfc);
      let p = (xf - fulc) * q - (xf - nfc) * r;
      q = 2.0 * (q - r);
      if (q > 0.0) p = -p;
      q = Math.abs(q);
      r = e;
      e = rat;
      if (Math.abs(p) < Math.abs(0.5 * q * r) && p > q * (a - xf) && p < q * (b - xf)) {
        rat = p / q;
        x = xf + rat;
        if (x - a < tol2 || b - x < tol2) {
          const si = sign(xm - xf) + (xm - xf === 0 ? 1 : 0);
          rat = tol1 * si;
        }
      } else {
        golden = true;
      }
    }
    if (golden) {
      e = xf >= xm ? a - xf : b - xf;
      rat = goldenMean * e;
    }
    const si = sign(rat) + (rat === 0 ? 1 : 0);
    x = xf + si * Math.max(Math.abs(rat), tol1);
    fu = f(x);
    num += 1;

    if (fu <= fx) {
      if (x >= xf) a = xf;
      else b = xf;
      fulc = nfc;
      ffulc = fnfc;
      nfc = xf;
      fnfc = fx;
      xf = x;
      fx = fu;
    } else {
      if (x < xf) a = x;
      else b = x;
      if (fu <= fnfc || nfc === xf) {
        fulc = nfc;
        ffulc = fnfc;
        nfc = x;
        fnfc = fu;
      } else if (fu <= ffulc || fulc === xf || fulc === nfc) {
        fulc = x;
        ffulc = fu;
      }
    }
    xm = 0.5 * (a + b);
    tol1 = sqrtEps * Math.abs(xf) + xatol / 3.0;
    tol2 = 2.0 * tol1;
    if (num >= maxfun) break;
  }
  return xf;
}

function parseOrdOptions(
  fn: string,
  analogOrOpts?: boolean | IirOrdOptions,
  fsArg?: number
): { analog: boolean; fs?: number } {
  let analog = false;
  let fs = fsArg;
  if (typeof analogOrOpts === 'boolean') {
    analog = analogOrOpts;
  } else if (typeof analogOrOpts === 'object' && analogOrOpts !== null) {
    if (analogOrOpts.analog !== undefined) analog = analogOrOpts.analog;
    if (analogOrOpts.fs !== undefined) fs = analogOrOpts.fs;
  } else if (analogOrOpts !== undefined) {
    throw new TypeError(`${fn}: expected boolean or options object (got ${typeof analogOrOpts})`);
  }
  if (analog && fs !== undefined) {
    throw new RangeError(`${fn}: fs cannot be specified for an analog filter`);
  }
  if (fs !== undefined && (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0))) {
    throw new RangeError(`${fn}: fs must be a positive finite number (got ${fs})`);
  }
  return { analog, fs };
}

function computeFilterOrder(
  fn: string,
  family: OrdFamily,
  wp: number | readonly [number, number],
  ws: number | readonly [number, number],
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fsArg?: number
): { N: number; Wn: number | [number, number] } {
  const { analog, fs } = parseOrdOptions(fn, analogOrOpts, fsArg);
  if (typeof gpass !== 'number' || !Number.isFinite(gpass) || !(gpass > 0)) {
    throw new RangeError(`${fn}: gpass must be a positive finite number`);
  }
  if (typeof gstop !== 'number' || !Number.isFinite(gstop) || !(gstop > gpass)) {
    throw new RangeError(`${fn}: gstop must be a finite number greater than gpass`);
  }

  const readEdge = (val: unknown, label: string): number[] => {
    if (typeof val === 'number') return [val];
    if (
      Array.isArray(val) &&
      val.length === 2 &&
      typeof val[0] === 'number' &&
      typeof val[1] === 'number'
    ) {
      return [val[0], val[1]];
    }
    throw new TypeError(`${fn}: ${label} must be a number or a [low, high] numeric pair`);
  };

  let wpArr = readEdge(wp, 'wp');
  let wsArr = readEdge(ws, 'ws');
  if (wpArr.length !== wsArr.length) {
    throw new RangeError(`${fn}: wp and ws must both be scalars or both be [low, high] pairs`);
  }
  if (!analog && fs !== undefined) {
    wpArr = wpArr.map((v) => (2 * v) / fs);
    wsArr = wsArr.map((v) => (2 * v) / fs);
  }
  for (const v of [...wpArr, ...wsArr]) {
    if (!Number.isFinite(v)) throw new RangeError(`${fn}: edge frequencies must be finite`);
    if (analog) {
      if (!(v > 0)) throw new RangeError(`${fn}: analog edge frequencies must be positive`);
    } else if (!(v > 0 && v < 1)) {
      throw new RangeError(`${fn}: all edge frequencies must satisfy 0 < f < 1`);
    }
  }
  if (wpArr.length === 2 && (!(wpArr[0] < wpArr[1]) || !(wsArr[0] < wsArr[1]))) {
    throw new RangeError(`${fn}: band-edge pairs must satisfy f[0] < f[1]`);
  }

  // filter_type: 1 low, 2 high, 3 stop, 4 pass
  let filterType = 2 * (wpArr.length - 1) + 1;
  if (wpArr[0] >= wsArr[0]) filterType += 1;

  const passb = analog ? wpArr.slice() : wpArr.map((f) => Math.tan((Math.PI * f) / 2));
  const stopb = analog ? wsArr.slice() : wsArr.map((f) => Math.tan((Math.PI * f) / 2));

  const GSTOP = Math.pow(10, 0.1 * Math.abs(gstop));
  const GPASS = Math.pow(10, 0.1 * Math.abs(gpass));

  let nat: number;
  if (filterType === 1) {
    nat = stopb[0] / passb[0];
  } else if (filterType === 2) {
    nat = passb[0] / stopb[0];
  } else if (filterType === 3) {
    const sb: [number, number] = [stopb[0], stopb[1]];
    const pb0: [number, number] = [passb[0], passb[1]];
    const wp0 = fminbound(
      (v) => bandStopObjective(v, 0, pb0, sb, gpass, gstop, family),
      passb[0],
      stopb[0] - 1e-12
    );
    const wp1 = fminbound(
      (v) => bandStopObjective(v, 1, pb0, sb, gpass, gstop, family),
      stopb[1] + 1e-12,
      passb[1]
    );
    passb[0] = wp0;
    passb[1] = wp1;
    const nat0 = (stopb[0] * (passb[0] - passb[1])) / (stopb[0] * stopb[0] - passb[0] * passb[1]);
    const nat1 = (stopb[1] * (passb[0] - passb[1])) / (stopb[1] * stopb[1] - passb[0] * passb[1]);
    nat = Math.min(Math.abs(nat0), Math.abs(nat1));
  } else {
    const nat0 = (stopb[0] * stopb[0] - passb[0] * passb[1]) / (stopb[0] * (passb[0] - passb[1]));
    const nat1 = (stopb[1] * stopb[1] - passb[0] * passb[1]) / (stopb[1] * (passb[0] - passb[1]));
    nat = Math.min(Math.abs(nat0), Math.abs(nat1));
  }

  const toOut = (w: number): number => {
    const base = analog ? w : (Math.atan(w) * 2.0) / Math.PI;
    return !analog && fs !== undefined ? (base * fs) / 2 : base;
  };

  if (family === 'butter') {
    const N = Math.ceil(Math.log10((GSTOP - 1.0) / (GPASS - 1.0)) / (2 * Math.log10(nat)));
    const W0 = Math.pow(GPASS - 1.0, -1.0 / (2.0 * N));
    if (filterType === 1) return { N, Wn: toOut(W0 * passb[0]) };
    if (filterType === 2) return { N, Wn: toOut(passb[0] / W0) };
    if (filterType === 3) {
      const discr = Math.sqrt(Math.pow(passb[1] - passb[0], 2) + 4 * W0 * W0 * passb[0] * passb[1]);
      const wn0 = (passb[1] - passb[0] + discr) / (2 * W0);
      const wn1 = (passb[1] - passb[0] - discr) / (2 * W0);
      const sorted = [Math.abs(wn0), Math.abs(wn1)].sort((x, y) => x - y);
      return { N, Wn: [toOut(sorted[0]), toOut(sorted[1])] };
    }
    const w0s = [-W0, W0].map(
      (s) =>
        -s * ((passb[1] - passb[0]) / 2.0) +
        Math.sqrt(((s * s) / 4.0) * Math.pow(passb[1] - passb[0], 2) + passb[0] * passb[1])
    );
    const sorted = w0s.map(Math.abs).sort((x, y) => x - y);
    return { N, Wn: [toOut(sorted[0]), toOut(sorted[1])] };
  }

  if (family === 'cheby1') {
    const N = Math.ceil(Math.acosh(Math.sqrt((GSTOP - 1.0) / (GPASS - 1.0))) / Math.acosh(nat));
    if (passb.length === 1) return { N, Wn: toOut(passb[0]) };
    return { N, Wn: [toOut(passb[0]), toOut(passb[1])] };
  }

  if (family === 'cheby2') {
    const vPassStop = Math.acosh(Math.sqrt((GSTOP - 1.0) / (GPASS - 1.0)));
    const N = Math.ceil(vPassStop / Math.acosh(nat));
    const newFreq = 1.0 / Math.cosh(vPassStop / N);
    if (filterType === 1) return { N, Wn: toOut(passb[0] / newFreq) };
    if (filterType === 2) return { N, Wn: toOut(passb[0] * newFreq) };
    if (filterType === 3) {
      const nat0 =
        (newFreq / 2.0) * (passb[0] - passb[1]) +
        Math.sqrt(
          (newFreq * newFreq * Math.pow(passb[1] - passb[0], 2)) / 4.0 + passb[1] * passb[0]
        );
      const nat1 = (passb[1] * passb[0]) / nat0;
      const sorted = [Math.abs(nat0), Math.abs(nat1)].sort((x, y) => x - y);
      return { N, Wn: [toOut(sorted[0]), toOut(sorted[1])] };
    }
    const nat0 =
      (1.0 / (2.0 * newFreq)) * (passb[0] - passb[1]) +
      Math.sqrt(Math.pow(passb[1] - passb[0], 2) / (4.0 * newFreq * newFreq) + passb[1] * passb[0]);
    const nat1 = (passb[0] * passb[1]) / nat0;
    const sorted = [Math.abs(nat0), Math.abs(nat1)].sort((x, y) => x - y);
    return { N, Wn: [toOut(sorted[0]), toOut(sorted[1])] };
  }

  // Elliptic (`ellipord`)
  const k = 1 / nat;
  const k1 = Math.sqrt((GPASS - 1.0) / (GSTOP - 1.0));
  const kSq = k * k;
  const k1Sq = k1 * k1;
  const N = Math.ceil(
    (ellipticKScalar(kSq) * ellipKm1(k1Sq)) / (ellipKm1(kSq) * ellipticKScalar(k1Sq))
  );
  if (passb.length === 1) return { N, Wn: toOut(passb[0]) };
  return { N, Wn: [toOut(passb[0]), toOut(passb[1])] };
}

/**
 * Minimum Butterworth filter order and natural frequency `Wn` meeting a
 * passband/stopband specification, matching `scipy.signal.buttord` and MATLAB `buttord`.
 */
export function buttord(
  wp: number,
  ws: number,
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fs?: number
): { N: number; Wn: number };
export function buttord(
  wp: readonly [number, number],
  ws: readonly [number, number],
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fs?: number
): { N: number; Wn: [number, number] };
export function buttord(
  wp: number | readonly [number, number],
  ws: number | readonly [number, number],
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fs?: number
): { N: number; Wn: number | [number, number] } {
  return computeFilterOrder('buttord', 'butter', wp, ws, gpass, gstop, analogOrOpts, fs);
}

/**
 * Minimum Chebyshev Type I filter order and natural frequency `Wn` meeting a
 * passband/stopband specification, matching `scipy.signal.cheb1ord` and MATLAB `cheb1ord`.
 */
export function cheb1ord(
  wp: number,
  ws: number,
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fs?: number
): { N: number; Wn: number };
export function cheb1ord(
  wp: readonly [number, number],
  ws: readonly [number, number],
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fs?: number
): { N: number; Wn: [number, number] };
export function cheb1ord(
  wp: number | readonly [number, number],
  ws: number | readonly [number, number],
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fs?: number
): { N: number; Wn: number | [number, number] } {
  return computeFilterOrder('cheb1ord', 'cheby1', wp, ws, gpass, gstop, analogOrOpts, fs);
}

/**
 * Minimum Chebyshev Type II filter order and natural frequency `Wn` meeting a
 * passband/stopband specification, matching `scipy.signal.cheb2ord` and MATLAB `cheb2ord`.
 */
export function cheb2ord(
  wp: number,
  ws: number,
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fs?: number
): { N: number; Wn: number };
export function cheb2ord(
  wp: readonly [number, number],
  ws: readonly [number, number],
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fs?: number
): { N: number; Wn: [number, number] };
export function cheb2ord(
  wp: number | readonly [number, number],
  ws: number | readonly [number, number],
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fs?: number
): { N: number; Wn: number | [number, number] } {
  return computeFilterOrder('cheb2ord', 'cheby2', wp, ws, gpass, gstop, analogOrOpts, fs);
}

/**
 * Minimum elliptic (Cauer) filter order and natural frequency `Wn` meeting a
 * passband/stopband specification, matching `scipy.signal.ellipord` and MATLAB `ellipord`.
 */
export function ellipord(
  wp: number,
  ws: number,
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fs?: number
): { N: number; Wn: number };
export function ellipord(
  wp: readonly [number, number],
  ws: readonly [number, number],
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fs?: number
): { N: number; Wn: [number, number] };
export function ellipord(
  wp: number | readonly [number, number],
  ws: number | readonly [number, number],
  gpass: number,
  gstop: number,
  analogOrOpts?: boolean | IirOrdOptions,
  fs?: number
): { N: number; Wn: number | [number, number] } {
  return computeFilterOrder('ellipord', 'ellip', wp, ws, gpass, gstop, analogOrOpts, fs);
}

// ---------------------------------------------------------------------------
// `zpk2sos`, `sosfilt`, and stateful SOS helpers (`sosfiltZi`, `sosfiltState`)
// ---------------------------------------------------------------------------

/**
 * Group zeros, poles, and gain into cascaded second-order sections
 * `[[b0, b1, b2, 1, a1, a2], ...]`, matching `scipy.signal.zpk2sos` nearest-pole
 * pairing.
 */
export const zpk2sos = /* @__PURE__ */ mathTyped('zpk2sos', {
  'any, any, number': zpk2sosValue,
}) as typeof zpk2sosArray &
  ((z: VectorMatrix, p: readonly ComplexRootInput[] | VectorMatrix, k: number) => OutputMatrix) &
  ((z: readonly ComplexRootInput[], p: VectorMatrix, k: number) => OutputMatrix) &
  typeof zpk2sosValue;

function zpk2sosValue(
  z: readonly ComplexRootInput[] | VectorMatrix,
  p: readonly ComplexRootInput[] | VectorMatrix,
  k: number
) {
  const zeros = matrixVector(z) ? (vectorMatrixEntries('zpk2sos', z) as ComplexRootInput[]) : z;
  const poles = matrixVector(p) ? (vectorMatrixEntries('zpk2sos', p) as ComplexRootInput[]) : p;
  const sections = zpk2sosArray(zeros, poles, k);
  const container = matrixVector(z) ? z : matrixVector(p) ? p : undefined;
  return container ? matrixResult(container, sections, [sections.length, 6]) : sections;
}

function zpk2sosArray(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number
): number[][] {
  return zpk2sosNearest(z, p, k, false);
}

/**
 * Steady-state initial conditions for cascaded second-order sections (`scipy.signal.sosfilt_zi`),
 * returning an `nSections x 2` matrix of delay states so a constant unit step has no transient.
 */
export function sosfiltZi(sosInput: NativeMatrixInput<readonly (readonly number[])[]>): number[][] {
  const sos: readonly (readonly number[])[] = nativeMatrixRows(sosInput);
  const zi: number[][] = [];
  let scale = 1;
  for (const section of sos) {
    if (section.length !== 6) {
      throw new RangeError('sosfiltZi: each section must have 6 coefficients [b0,b1,b2,a0,a1,a2]');
    }
    const [b0, b1, b2, a0, a1, a2] = section;
    if (a0 === 0) throw new RangeError('sosfiltZi: a0 must be non-zero');
    const bn0 = b0 / a0;
    const bn1 = b1 / a0;
    const bn2 = b2 / a0;
    const an1 = a1 / a0;
    const an2 = a2 / a0;
    // Closed-form 2x2 solve of (I - A^T) z = B for direct-form II transposed biquad:
    // z[0] = (bn1 + bn2 - (an1 + an2) * bn0) / (1 + an1 + an2)
    // z[1] = bn2 - an2 * (bn0 + z[0])
    const denom = 1 + an1 + an2;
    if (Math.abs(denom) < 1e-14) {
      throw new NumericError({
        reason: 'singular',
        fn: 'sosfiltZi',
        message: 'sosfiltZi: section has a pole at z=1; steady-state zi is undefined',
      });
    }
    const z0 = (bn1 + bn2 - (an1 + an2) * bn0) / denom;
    const z1 = bn2 - an2 * (bn0 + z0);
    zi.push([scale * z0, scale * z1]);
    // DC gain of this section propagates the steady-state input level to the next section.
    scale *= (bn0 + bn1 + bn2) / denom;
  }
  return zi;
}

/**
 * Stateful cascaded second-order section filter returning `{ y, zf }`.
 */
export function sosfiltState(
  sos: readonly (readonly number[])[],
  x: number[],
  zi?: readonly (readonly number[])[]
): { y: number[]; zf: number[][] } {
  let y = x.slice();
  const zf: number[][] = [];
  for (let s = 0; s < sos.length; s++) {
    const section = sos[s];
    if (section.length !== 6) {
      throw new RangeError('sosfilt: each section must have 6 coefficients [b0,b1,b2,a0,a1,a2]');
    }
    const [b0, b1, b2, a0, a1, a2] = section;
    const secZi = zi ? [zi[s][0], zi[s][1]] : undefined;
    const res = lfilterState([b0, b1, b2], [a0, a1, a2], y, secZi);
    y = res.y;
    zf.push(res.zf);
  }
  return { y, zf };
}

/**
 * Apply a cascade of second-order sections (`[[b0,b1,b2,a0,a1,a2], ...]`, as
 * produced by `zpk2sos`) to `x`, each biquad in direct-form-II transposed.
 * Matches `scipy.signal.sosfilt(sos, x)`.
 */
export const sosfilt = /* @__PURE__ */ mathTyped('sosfilt', { 'any, any': sosfiltValue }) as ((
  sos: readonly (readonly number[])[],
  x: Vec
) => number[]) &
  ((sos: NativeMatrixInput<readonly (readonly number[])[]>, x: VectorMatrix) => OutputMatrix) &
  ((sos: VectorMatrix, x: Vec) => OutputMatrix) &
  typeof sosfiltValue;

function sosfiltValue(
  sos: NativeMatrixInput<readonly (readonly number[])[]>,
  x: Vec | VectorMatrix
) {
  const samples = matrixVector(x) ? (vectorMatrixEntries('sosfilt', x) as number[]) : x;
  const filtered = sosfiltArray(sos, samples);
  if (matrixVector(x)) return vectorResult(x, filtered);
  return matrixVector(sos) ? vectorResult(sos, filtered) : filtered;
}

function sosfiltArray(
  sosInput: NativeMatrixInput<readonly (readonly number[])[]>,
  x: Vec
): number[] {
  const sos: readonly (readonly number[])[] = nativeMatrixRows(sosInput);
  let y = numberVector('sosfilt', x);
  for (const section of sos) {
    if (section.length !== 6) {
      throw new RangeError('sosfilt: each section must have 6 coefficients [b0,b1,b2,a0,a1,a2]');
    }
    const [b0, b1, b2, a0, a1, a2] = section;
    y = lfilter([b0, b1, b2], [a0, a1, a2], y);
  }
  return y;
}

export type { AnalogProto };
