/**
 * Additional orthogonal transforms, non-uniform Fourier transforms, and FFT length /
 * bit-order utilities:
 * - Fast Hankel Transform (`fht`, `ifht`, `fhtoffset`) — `scipy.fft`
 * - Discrete Hartley Transform (`dht`, `idht`)
 * - Fast Walsh-Hadamard Transform (`fwht`, `ifwht`) — MATLAB
 * - Length & bit/digit-reversal helpers (`nextFastLen`, `prevFastLen`, `nextpow2`, `pow2`,
 *   `bitrevorder`, `digitrevorder`) — SciPy / MATLAB
 * - Parameterized Fourier transform (`fourierParameters`) — Mathematica
 * - Non-uniform FFT (`nufft`, `nufftn`) — MATLAB
 *
 * @packageDocumentation
 */
import { logGammaComplexScalar } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { assertAllocSize, MAX_FAST_LEN_TARGET } from '../shared/limits.js';
import { bitReverse, fftExactFloat64 } from './transforms/fft-core-f64.js';
import {
  checkNonNegInt,
  normScale,
  parseNorm,
  reshapeToNested,
  transformAxisIrfft,
  transformAxisRfft,
  unwrapComplexND,
  unwrapRealND,
  unwrapToNestedArray,
  type ComplexSplit,
  type FftNorm,
} from './nd-fft-core.js';

// =============================================================================
// Fast Hankel Transform (FFTLog: scipy.fft.fht, ifht, fhtoffset)
// =============================================================================

const LN_2 = Math.LN2;

/** Real Pochhammer symbol `Gamma(z + m) / Gamma(z)` for real `z, m` (handles negative integers). */
function realPochhammer(z: number, m: number): number {
  if (m === 0) return 1;
  if (Number.isInteger(m)) {
    if (m > 0) {
      let prod = 1;
      for (let k = 0; k < m; k++) prod *= z + k;
      return prod;
    }
    let denom = 1;
    for (let k = 1; k <= -m; k++) denom *= z - k;
    return denom === 0 ? Infinity : 1 / denom;
  }
  const zm = z + m;
  const zNegInt = z <= 0 && Number.isInteger(z);
  const zmNegInt = zm <= 0 && Number.isInteger(zm);
  if (zNegInt && !zmNegInt) return 0;
  if (zmNegInt && !zNegInt) return Infinity;
  const lgNum = logGammaComplexScalar(zm, 0);
  const lgDen = logGammaComplexScalar(z, 0);
  const diffRe = lgNum.re - lgDen.re;
  const diffIm = lgNum.im - lgDen.im;
  return Math.exp(diffRe) * Math.cos(diffIm);
}

/**
 * Return the optimal logarithmic offset for {@link fht} / {@link ifht} closest to `initial`
 * that satisfies Hamilton's low-ringing condition, matching `scipy.fft.fhtoffset`.
 *
 * @param dln - Uniform logarithmic spacing of the transform (`> 0`)
 * @param mu - Order of the Hankel transform (any real number)
 * @param initial - Initial guess for the offset (default `0`)
 * @param bias - Power-law bias exponent (default `0`)
 * @returns Optimal logarithmic offset
 */
export function fhtoffset(dln: number, mu: number, initial: number = 0, bias: number = 0): number {
  if (
    typeof dln !== 'number' ||
    typeof mu !== 'number' ||
    typeof initial !== 'number' ||
    typeof bias !== 'number'
  ) {
    throw new TypeError('fhtoffset: dln, mu, initial, and bias must be numbers');
  }
  if (Number.isNaN(dln) || Number.isNaN(mu) || Number.isNaN(initial) || Number.isNaN(bias)) {
    return NaN;
  }
  if (!(dln > 0) || !Number.isFinite(dln)) {
    throw new RangeError(`fhtoffset: dln must be positive and finite (got ${dln})`);
  }
  const xp = (mu + 1 + bias) / 2;
  const xm = (mu + 1 - bias) / 2;
  const y = Math.PI / (2 * dln);
  const zp = logGammaComplexScalar(xp, y);
  const zm = logGammaComplexScalar(xm, y);
  const arg = (LN_2 - initial) / dln + (zp.im + zm.im) / Math.PI;
  return initial + (arg - Math.round(arg)) * dln;
}

/** Compute FFTLog kernel coefficients `u_m` for length `n`. */
function fhtCoefficients(
  n: number,
  dln: number,
  mu: number,
  offset: number,
  bias: number,
  inverse: boolean
): { re: Float64Array; im: Float64Array } {
  const half = Math.floor(n / 2) + 1;
  const uRe = new Float64Array(half);
  const uIm = new Float64Array(half);
  const xp = (mu + 1 + bias) / 2;
  const xm = (mu + 1 - bias) / 2;
  const yStep = Math.PI / (n * dln);

  for (let m = 0; m < half; m++) {
    const y = m * yStep;
    const lp = logGammaComplexScalar(xp, y);
    const lm = logGammaComplexScalar(xm, y);
    const logRe = lp.re - lm.re + LN_2 * bias;
    const logIm = lp.im + lm.im + 2 * y * (LN_2 - offset);
    const mag = Math.exp(logRe);
    uRe[m] = mag * Math.cos(logIm);
    uIm[m] = mag * Math.sin(logIm);
  }

  if (n % 2 === 0) {
    uIm[half - 1] = 0;
  }

  if (!Number.isFinite(uRe[0]) || !Number.isFinite(uIm[0])) {
    uRe[0] = Math.pow(2, bias) * realPochhammer(xm, xp - xm);
    uIm[0] = 0;
  }

  if (!inverse && !Number.isFinite(uRe[0])) {
    uRe[0] = 0;
    uIm[0] = 0;
  } else if (inverse && uRe[0] === 0 && uIm[0] === 0) {
    uRe[0] = Infinity;
    uIm[0] = 0;
  }

  return { re: uRe, im: uIm };
}

function runFhtCore(
  fn: string,
  input: unknown,
  dln: number,
  mu: number,
  offset: number,
  bias: number,
  inverse: boolean
): unknown {
  if (
    typeof dln !== 'number' ||
    typeof mu !== 'number' ||
    typeof offset !== 'number' ||
    typeof bias !== 'number'
  ) {
    throw new TypeError(`${fn}: dln, mu, offset, and bias must be numbers`);
  }
  if (!(dln > 0) || !Number.isFinite(dln)) {
    throw new RangeError(`${fn}: dln must be positive and finite (got ${dln})`);
  }
  const buf = unwrapRealND(fn, input);
  const ndim = buf.shape.length;
  const n = buf.shape[ndim - 1];
  if (n === 0 || buf.data.length === 0) {
    return reshapeToNested(buf.data, buf.shape);
  }

  const total = buf.data.length;
  const outer = total / n;
  const jc = (n - 1) / 2;
  const work = new Float64Array(buf.data);

  // Input bias scaling
  if (bias !== 0) {
    const inScale = new Float64Array(n);
    for (let j = 0; j < n; j++) {
      inScale[j] = inverse
        ? Math.exp(bias * ((j - jc) * dln + offset))
        : Math.exp(-bias * (j - jc) * dln);
    }
    for (let o = 0; o < outer; o++) {
      const base = o * n;
      for (let j = 0; j < n; j++) work[base + j] *= inScale[j];
    }
  }

  const coeff = fhtCoefficients(n, dln, mu, offset, bias, inverse);
  const spec = transformAxisRfft({ shape: buf.shape, data: work }, ndim - 1, n, 'backward');
  const half = spec.shape[ndim - 1];

  for (let o = 0; o < outer; o++) {
    const base = o * half;
    for (let m = 0; m < half; m++) {
      const aRe = spec.re[base + m];
      const aIm = spec.im[base + m];
      const uRe = coeff.re[m];
      const uIm = coeff.im[m];
      if (!inverse) {
        spec.re[base + m] = aRe * uRe - aIm * uIm;
        spec.im[base + m] = aRe * uIm + aIm * uRe;
      } else {
        // Divide by conj(u) = (uRe - i*uIm): (a * u) / |u|^2
        const denom = uRe * uRe + uIm * uIm;
        spec.re[base + m] = (aRe * uRe - aIm * uIm) / denom;
        spec.im[base + m] = (aRe * uIm + aIm * uRe) / denom;
      }
    }
  }

  const back = transformAxisIrfft(spec, ndim - 1, n, 'backward');

  // Flip along last axis and apply output bias scaling
  const outScale = bias !== 0 ? new Float64Array(n) : undefined;
  if (outScale !== undefined) {
    for (let j = 0; j < n; j++) {
      outScale[j] = inverse
        ? Math.exp(bias * (j - jc) * dln)
        : Math.exp(-bias * ((j - jc) * dln + offset));
    }
  }

  const out = new Float64Array(total);
  for (let o = 0; o < outer; o++) {
    const base = o * n;
    for (let j = 0; j < n; j++) {
      const val = back.data[base + (n - 1 - j)];
      out[base + j] = outScale !== undefined ? val * outScale[j] : val;
    }
  }

  return reshapeToNested(out, buf.shape);
}

/**
 * Fast Hankel Transform (FFTLog algorithm), matching `scipy.fft.fht`.
 *
 * Computes the discrete Hankel transform of a logarithmically spaced periodic sequence
 * along the last axis.
 *
 * @param a - Real input sequence (1-D or N-D; transformed along the last axis)
 * @param dln - Uniform logarithmic spacing of the input array (`> 0`)
 * @param mu - Order of the Bessel function `J_mu`
 * @param offset - Logarithmic offset of the output array (default `0`)
 * @param bias - Power-law bias exponent (default `0`)
 * @returns Transformed real array of the same shape as `a`
 */
export function fht(a: number[], dln: number, mu: number, offset?: number, bias?: number): number[];
export function fht(
  a: number[][],
  dln: number,
  mu: number,
  offset?: number,
  bias?: number
): number[][];
export function fht(a: unknown, dln: number, mu: number, offset?: number, bias?: number): unknown;
export function fht(
  a: unknown,
  dln: number,
  mu: number,
  offset: number = 0,
  bias: number = 0
): unknown {
  return runFhtCore('fht', a, dln, mu, offset, bias, false);
}

/**
 * Inverse Fast Hankel Transform (FFTLog algorithm), matching `scipy.fft.ifht`.
 *
 * @param A - Real transformed sequence (1-D or N-D; transformed along the last axis)
 * @param dln - Uniform logarithmic spacing (`> 0`)
 * @param mu - Order of the Hankel transform
 * @param offset - Logarithmic offset (default `0`)
 * @param bias - Power-law bias exponent (default `0`)
 * @returns Reconstructed real array of the same shape as `A`
 */
export function ifht(
  A: number[],
  dln: number,
  mu: number,
  offset?: number,
  bias?: number
): number[];
export function ifht(
  A: number[][],
  dln: number,
  mu: number,
  offset?: number,
  bias?: number
): number[][];
export function ifht(A: unknown, dln: number, mu: number, offset?: number, bias?: number): unknown;
export function ifht(
  A: unknown,
  dln: number,
  mu: number,
  offset: number = 0,
  bias: number = 0
): unknown {
  return runFhtCore('ifht', A, dln, mu, offset, bias, true);
}

// =============================================================================
// Discrete Hartley Transform (DHT / IDHT)
// =============================================================================

/** Options for {@link dht} and {@link idht}. */
export interface DhtOptions {
  /** Transform length (zero-padded or cropped). */
  n?: number;
  /** Normalization mode: `'backward'` (default), `'ortho'`, or `'forward'`. */
  norm?: FftNorm;
}

function runDht(fn: string, x: unknown, inverse: boolean, opts?: DhtOptions): number[] {
  const buf = unwrapRealND(fn, x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`${fn}: expected a 1-D real input (got ${buf.shape.length}-D)`);
  }
  const norm = parseNorm(fn, opts?.norm);
  const n = checkNonNegInt(fn, 'n', opts?.n) ?? buf.shape[0];
  if (n === 0) return [];
  const lane = new Float64Array(n);
  const copyLen = Math.min(buf.shape[0], n);
  let hasNaN = false;
  for (let i = 0; i < copyLen; i++) {
    const v = buf.data[i];
    lane[i] = v;
    if (v !== v) hasNaN = true;
  }
  if (hasNaN) return new Array<number>(n).fill(NaN);
  const spec = fftExactFloat64(lane, undefined, false);
  // DHT[k] = Re(FFT[k]) - Im(FFT[k]) = sum x[j] * (cos(2pi j k / n) + sin(2pi j k / n))
  const scale = inverse
    ? norm === 'ortho'
      ? 1 / Math.sqrt(n)
      : norm === 'forward'
        ? 1
        : 1 / n
    : normScale(n, norm, false);
  const out = new Array<number>(n);
  for (let k = 0; k < n; k++) {
    out[k] = (spec.real[k] - spec.imag[k]) * scale;
  }
  return out;
}

/**
 * Discrete Hartley Transform: `H[k] = sum_{j=0}^{n-1} x[j] * cas(2*pi*j*k / n)`
 * where `cas(theta) = cos(theta) + sin(theta)`. Computed in O(n log n) via {@link fftExactFloat64}.
 *
 * @param x - Real 1-D input signal
 * @param opts - `{ n?, norm? }` (`'backward'` unscaled, `'ortho'` scaled by `1/sqrt(n)`, `'forward'` by `1/n`)
 * @returns Real Hartley transform coefficients
 */
export function dht(x: unknown, opts?: DhtOptions): number[] {
  return runDht('dht', x, false, opts);
}

/**
 * Inverse Discrete Hartley Transform. Since the DHT is its own inverse up to scaling,
 * `idht(dht(x, opts), opts)` reconstructs `x`.
 *
 * @param X - Real 1-D Hartley coefficients
 * @param opts - `{ n?, norm? }` matching the forward {@link dht} call
 * @returns Reconstructed real signal
 */
export function idht(X: unknown, opts?: DhtOptions): number[] {
  return runDht('idht', X, true, opts);
}

// =============================================================================
// Fast Walsh-Hadamard Transform (MATLAB fwht / ifwht)
// =============================================================================

/** Basis ordering for {@link fwht} and {@link ifwht}, matching MATLAB. */
export type FwhtOrdering = 'sequency' | 'hadamard' | 'dyadic';

function parseFwhtArgs(
  fn: string,
  nOrOrdering?: number | FwhtOrdering,
  orderingArg?: FwhtOrdering
): { n?: number; ordering: FwhtOrdering } {
  let n: number | undefined;
  let orderingRaw: unknown;
  if (typeof nOrOrdering === 'string') {
    orderingRaw = nOrOrdering;
  } else {
    n = checkNonNegInt(fn, 'n', nOrOrdering);
    orderingRaw = orderingArg;
  }
  const ordering = orderingRaw === undefined ? 'sequency' : orderingRaw;
  if (ordering !== 'sequency' && ordering !== 'hadamard' && ordering !== 'dyadic') {
    throw new RangeError(
      `${fn}: ordering must be 'sequency', 'hadamard', or 'dyadic' (got ${String(ordering)})`
    );
  }
  return { n, ordering };
}

function hadamardButterflyInPlace(data: Float64Array): void {
  const n = data.length;
  for (let half = 1; half < n; half <<= 1) {
    const step = half << 1;
    for (let i = 0; i < n; i += step) {
      for (let j = 0; j < half; j++) {
        const a = data[i + j];
        const b = data[i + j + half];
        data[i + j] = a + b;
        data[i + j + half] = a - b;
      }
    }
  }
}

function permuteHadamardIndex(k: number, bits: number, ordering: FwhtOrdering): number {
  if (ordering === 'hadamard') return k;
  if (ordering === 'dyadic') return bitReverse(k, bits);
  // Sequency (Walsh) order: bit-reversal of Gray code of k.
  return bitReverse(k ^ (k >>> 1), bits);
}

function runFwht(
  fn: string,
  x: unknown,
  inverse: boolean,
  nOrOrdering?: number | FwhtOrdering,
  orderingArg?: FwhtOrdering
): number[] {
  const buf = unwrapRealND(fn, x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`${fn}: expected a 1-D real input (got ${buf.shape.length}-D)`);
  }
  const { n: nOpt, ordering } = parseFwhtArgs(fn, nOrOrdering, orderingArg);
  const inLen = buf.shape[0];
  if (inLen === 0 && nOpt === undefined) return [];

  let N: number;
  if (nOpt !== undefined) {
    if (nOpt === 0) return [];
    if ((nOpt & (nOpt - 1)) !== 0) {
      throw new RangeError(`${fn}: transform length n must be a power of 2 (got ${nOpt})`);
    }
    N = nOpt;
  } else {
    N = 1;
    while (N < inLen) N *= 2;
  }
  assertAllocSize(fn, [N]);

  const bits = Math.round(Math.log2(N));
  const work = new Float64Array(N);
  const copyLen = Math.min(inLen, N);

  if (!inverse) {
    for (let i = 0; i < copyLen; i++) work[i] = buf.data[i];
    hadamardButterflyInPlace(work);
    const out = new Array<number>(N);
    for (let k = 0; k < N; k++) {
      out[k] = work[permuteHadamardIndex(k, bits, ordering)] / N;
    }
    return out;
  }

  // Inverse: scatter input from chosen ordering back into Hadamard order, then butterfly (unscaled).
  for (let k = 0; k < copyLen; k++) {
    work[permuteHadamardIndex(k, bits, ordering)] = buf.data[k];
  }
  hadamardButterflyInPlace(work);
  return Array.from(work);
}

/**
 * Fast Walsh-Hadamard Transform, matching MATLAB `fwht(x, n, ordering)`.
 *
 * Zero-pads `x` to the next power of two (or to explicit power-of-two `n`) and divides
 * by `N` (MATLAB convention). Supports `'sequency'` (default), `'hadamard'`, and `'dyadic'`
 * basis orderings.
 *
 * @param x - Real 1-D input signal
 * @param nOrOrdering - Power-of-two transform length `n`, or ordering string
 * @param ordering - Basis ordering (`'sequency' | 'hadamard' | 'dyadic'`, default `'sequency'`)
 * @returns Walsh-Hadamard transform coefficients of length `N`
 */
export function fwht(
  x: unknown,
  nOrOrdering?: number | FwhtOrdering,
  ordering?: FwhtOrdering
): number[] {
  return runFwht('fwht', x, false, nOrOrdering, ordering);
}

/**
 * Inverse Fast Walsh-Hadamard Transform, matching MATLAB `ifwht(x, n, ordering)`.
 *
 * @param x - Real 1-D Walsh-Hadamard coefficients
 * @param nOrOrdering - Power-of-two transform length `n`, or ordering string
 * @param ordering - Basis ordering (`'sequency' | 'hadamard' | 'dyadic'`, default `'sequency'`)
 * @returns Reconstructed real signal of length `N`
 */
export function ifwht(
  x: unknown,
  nOrOrdering?: number | FwhtOrdering,
  ordering?: FwhtOrdering
): number[] {
  return runFwht('ifwht', x, true, nOrOrdering, ordering);
}

// =============================================================================
// Length & Bit-Order Helpers (SciPy next_fast_len/prev_fast_len, MATLAB helpers)
// =============================================================================

/**
 * Find the next fast FFT length `>= target`, matching `scipy.fft.next_fast_len(target, real)`.
 *
 * Uses 5-smooth numbers (`2^a * 3^b * 5^c`) when `real = true` and 11-smooth numbers
 * (`2^a * 3^b * 5^c * 7^d * 11^e`) when `real = false` (default), matching pocketfft.
 *
 * @param target - Minimum desired length (non-negative integer, at most `MAX_FAST_LEN_TARGET`)
 * @param real - If `true`, restrict to 5-smooth real-FFT lengths (default `false`)
 * @returns Smallest fast length `>= target`
 */
export function nextFastLen(target: number, real: boolean = false): number {
  if (typeof target !== 'number') {
    throw new TypeError(`nextFastLen: target must be a number (got ${typeof target})`);
  }
  if (!Number.isInteger(target) || target < 0) {
    throw new RangeError(`nextFastLen: target must be a non-negative integer (got ${target})`);
  }
  if (target > MAX_FAST_LEN_TARGET) {
    throw new RangeError(
      `nextFastLen: target must be at most ${MAX_FAST_LEN_TARGET} (got ${target})`
    );
  }
  if (target <= 6) return target;
  if (!real && target <= 11) return target;

  let best = Infinity;
  const maxP11 = real ? 1 : target;
  const maxP7 = real ? 1 : target;

  for (let p11 = 1; ; p11 *= 11) {
    for (let p7 = p11; ; p7 *= 7) {
      for (let p5 = p7; ; p5 *= 5) {
        for (let p3 = p5; ; p3 *= 3) {
          let cand = p3;
          while (cand < target) cand *= 2;
          if (cand < best) best = cand;
          if (p3 >= target) break;
        }
        if (p5 >= target) break;
      }
      if (p7 >= maxP7) break;
    }
    if (p11 >= maxP11) break;
  }
  return best;
}

/**
 * Find the largest fast FFT length `<= target`, matching `scipy.fft.prev_fast_len(target, real)`.
 *
 * Uses 5-smooth numbers when `real = true` and 11-smooth numbers when `real = false` (default).
 *
 * @param target - Maximum desired length (non-negative integer, at most `MAX_FAST_LEN_TARGET`)
 * @param real - If `true`, restrict to 5-smooth real-FFT lengths (default `false`)
 * @returns Largest fast length `<= target`
 */
export function prevFastLen(target: number, real: boolean = false): number {
  if (typeof target !== 'number') {
    throw new TypeError(`prevFastLen: target must be a number (got ${typeof target})`);
  }
  if (!Number.isInteger(target) || target < 0) {
    throw new RangeError(`prevFastLen: target must be a non-negative integer (got ${target})`);
  }
  if (target > MAX_FAST_LEN_TARGET) {
    throw new RangeError(
      `prevFastLen: target must be at most ${MAX_FAST_LEN_TARGET} (got ${target})`
    );
  }
  if (target <= 6) return target;
  if (!real && target <= 11) return target;

  let best = 1;
  const maxP11 = real ? 1 : target;
  const maxP7 = real ? 1 : target;

  for (let p11 = 1; p11 <= maxP11; p11 *= 11) {
    for (let p7 = p11; p7 <= maxP7; p7 *= 7) {
      for (let p5 = p7; p5 <= target; p5 *= 5) {
        for (let p3 = p5; p3 <= target; p3 *= 3) {
          let cand = p3;
          while (cand * 2 <= target) cand *= 2;
          if (cand > best) best = cand;
        }
      }
    }
  }
  return best;
}

function nextpow2Scalar(v: number): number {
  if (Number.isNaN(v)) return NaN;
  if (!Number.isFinite(v)) return Infinity;
  const a = Math.abs(v);
  if (a === 0) return 0;
  // Exact binary exponent: avoid log2 rounding drift at exact powers of two.
  const p = Math.ceil(Math.log2(a));
  return Math.pow(2, p - 1) >= a ? p - 1 : p;
}

/**
 * Exponent of the next power of 2 greater than or equal to `|n|`, matching MATLAB `nextpow2`.
 * For `n === 0`, returns `0`. Maps element-wise over arrays / nested arrays.
 *
 * @param n - Real number or nested array of numbers
 * @returns Integer exponent `p` such that `2^p >= |n|` (or array of exponents)
 */
export function nextpow2(n: number): number;
export function nextpow2(n: readonly number[]): number[];
export function nextpow2(n: unknown): unknown;
export function nextpow2(n: unknown): unknown {
  if (typeof n === 'number') return nextpow2Scalar(n);
  if (Array.isArray(n)) return n.map((el) => nextpow2(el));
  if (ArrayBuffer.isView(n) && !(n instanceof DataView)) {
    return Array.from(n as ArrayBufferView & ArrayLike<number>, nextpow2Scalar);
  }
  throw new TypeError(`nextpow2: expected a number or array (got ${typeof n})`);
}

function mapPow2Unary(x: unknown): unknown {
  if (typeof x === 'number') return Math.pow(2, x);
  if (Array.isArray(x)) return x.map(mapPow2Unary);
  if (ArrayBuffer.isView(x) && !(x instanceof DataView)) {
    return Array.from(x as ArrayBufferView & ArrayLike<number>, (v) => Math.pow(2, v));
  }
  throw new TypeError(`pow2: expected a number or array (got ${typeof x})`);
}

function mapPow2Binary(f: unknown, e: unknown): unknown {
  if (typeof f === 'number' && typeof e === 'number') {
    return f * Math.pow(2, Math.trunc(e));
  }
  const fArr =
    typeof f === 'number'
      ? null
      : Array.isArray(f)
        ? f
        : ArrayBuffer.isView(f) && !(f instanceof DataView)
          ? Array.from(f as ArrayBufferView & ArrayLike<unknown>)
          : undefined;
  const eArr =
    typeof e === 'number'
      ? null
      : Array.isArray(e)
        ? e
        : ArrayBuffer.isView(e) && !(e instanceof DataView)
          ? Array.from(e as ArrayBufferView & ArrayLike<unknown>)
          : undefined;
  if (fArr === undefined || eArr === undefined) {
    throw new TypeError('pow2: expected numbers or arrays');
  }
  if (fArr !== null && eArr !== null) {
    if (fArr.length !== eArr.length) {
      throw new RangeError(
        `pow2: array lengths must match (got ${fArr.length} and ${eArr.length})`
      );
    }
    return fArr.map((fv, i) => mapPow2Binary(fv, eArr[i]));
  }
  if (fArr !== null) return fArr.map((fv) => mapPow2Binary(fv, e));
  return eArr!.map((ev) => mapPow2Binary(f, ev));
}

/**
 * Base-2 power and floating-point scaling, matching MATLAB `pow2`:
 * - `pow2(x)` returns `2^x`.
 * - `pow2(f, e)` returns `f * 2^trunc(e)` (equivalent to C `ldexp`).
 *
 * @param f - Exponent (1-arg form) or significand (2-arg form); number or array
 * @param e - Optional integer exponent (truncated toward zero); number or array
 * @returns Scaled value(s)
 */
export function pow2(f: number, e?: number): number;
export function pow2(f: readonly number[], e?: number | readonly number[]): number[];
export function pow2(f: number, e: readonly number[]): number[];
export function pow2(f: unknown, e?: unknown): unknown;
export function pow2(f: unknown, e?: unknown): unknown {
  return e === undefined ? mapPow2Unary(f) : mapPow2Binary(f, e);
}

/**
 * Permute an array into bit-reversed index order, matching MATLAB `bitrevorder`.
 * Input length must be a power of 2 (or 0).
 *
 * @param x - Input array or TypedArray of power-of-two length
 * @returns New array reordered by bit-reversed indices
 */
export function bitrevorder<T>(x: readonly T[]): T[];
export function bitrevorder(x: unknown): unknown[];
export function bitrevorder(x: unknown): unknown[] {
  const arr = unwrapToNestedArray('bitrevorder', x);
  const n = arr.length;
  if (n === 0) return [];
  if ((n & (n - 1)) !== 0) {
    throw new RangeError(`bitrevorder: input length must be a power of 2 (got ${n})`);
  }
  const bits = Math.round(Math.log2(n));
  const out = new Array<unknown>(n);
  for (let i = 0; i < n; i++) {
    out[i] = arr[bitReverse(i, bits)];
  }
  return out;
}

/**
 * Permute an array into base-`radix` digit-reversed index order, matching MATLAB
 * `digitrevorder(x, radix)`. Input length must be an exact power of `radix` (or 0).
 *
 * @param x - Input array or TypedArray of length `radix^p`
 * @param radix - Integer base in `[2, 36]`
 * @returns New array reordered by digit-reversed indices
 */
export function digitrevorder<T>(x: readonly T[], radix: number): T[];
export function digitrevorder(x: unknown, radix: number): unknown[];
export function digitrevorder(x: unknown, radix: number): unknown[] {
  if (typeof radix !== 'number') {
    throw new TypeError(`digitrevorder: radix must be an integer (got ${typeof radix})`);
  }
  if (!Number.isInteger(radix) || radix < 2 || radix > 36) {
    throw new RangeError(`digitrevorder: radix must be an integer in [2, 36] (got ${radix})`);
  }
  const arr = unwrapToNestedArray('digitrevorder', x);
  const n = arr.length;
  if (n === 0) return [];
  let digits = 0;
  let power = 1;
  while (power < n) {
    power *= radix;
    digits++;
  }
  if (power !== n) {
    throw new RangeError(
      `digitrevorder: input length (${n}) must be an integer power of radix ${radix}`
    );
  }
  const out = new Array<unknown>(n);
  for (let i = 0; i < n; i++) {
    let val = i;
    let rev = 0;
    for (let d = 0; d < digits; d++) {
      rev = rev * radix + (val % radix);
      val = Math.floor(val / radix);
    }
    out[i] = arr[rev];
  }
  return out;
}

// =============================================================================
// Mathematica FourierParameters Transform
// =============================================================================

/**
 * Discrete Fourier transform with Mathematica `FourierParameters -> [a, b]` convention:
 * `X[k] = (1 / N^((1 - a) / 2)) * sum_{j=0}^{N-1} x[j] * exp(i * b * 2*pi*j*k / N)`.
 *
 * Common presets:
 * - `[0, 1]` (default): Mathematica standard unitary DFT
 * - `[1, -1]`: Signal processing (`numpy.fft.fft`)
 * - `[-1, 1]`: Data analysis (`numpy.fft.ifft`)
 *
 * Pass `inverse = true` for `InverseFourier` (uses `[-a, -b]`).
 *
 * @param x - Real or complex 1-D input array
 * @param params - `[a, b]` Fourier parameters (default `[0, 1]`)
 * @param inverse - If `true`, compute the matching inverse transform (default `false`)
 * @returns `{ re, im }` transformed spectrum
 */
export function fourierParameters(
  x: unknown,
  params: readonly [number, number] = [0, 1],
  inverse: boolean = false
): ComplexSplit<number[]> {
  if (
    !Array.isArray(params) ||
    params.length !== 2 ||
    typeof params[0] !== 'number' ||
    typeof params[1] !== 'number'
  ) {
    throw new TypeError('fourierParameters: params must be a [a, b] pair of numbers');
  }
  const buf = unwrapComplexND('fourierParameters', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`fourierParameters: expected a 1-D input (got ${buf.shape.length}-D)`);
  }
  const n = buf.shape[0];
  if (n === 0) return { re: [], im: [] };
  const a = inverse ? -params[0] : params[0];
  const b = inverse ? -params[1] : params[1];
  const scale = Math.pow(n, -(1 - a) / 2);

  for (let i = 0; i < n; i++) {
    if (buf.re[i] !== buf.re[i] || buf.im[i] !== buf.im[i]) {
      return { re: new Array<number>(n).fill(NaN), im: new Array<number>(n).fill(NaN) };
    }
  }

  if (b === -1) {
    const spec = fftExactFloat64(buf.re, buf.im, false);
    const re = new Array<number>(n);
    const im = new Array<number>(n);
    for (let k = 0; k < n; k++) {
      re[k] = spec.real[k] * scale;
      im[k] = spec.imag[k] * scale;
    }
    return { re, im };
  }
  if (b === 1) {
    // fftExactFloat64(..., true) computes (1/n) * sum x[j] exp(+2pi i j k / n)
    const spec = fftExactFloat64(buf.re, buf.im, true);
    const factor = n * scale;
    const re = new Array<number>(n);
    const im = new Array<number>(n);
    for (let k = 0; k < n; k++) {
      re[k] = spec.real[k] * factor;
      im[k] = spec.imag[k] * factor;
    }
    return { re, im };
  }

  const re = new Array<number>(n);
  const im = new Array<number>(n);
  const twoPiBOverN = (2 * Math.PI * b) / n;
  for (let k = 0; k < n; k++) {
    let sr = 0;
    let si = 0;
    for (let j = 0; j < n; j++) {
      const ang = twoPiBOverN * j * k;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      sr += buf.re[j] * c - buf.im[j] * s;
      si += buf.re[j] * s + buf.im[j] * c;
    }
    re[k] = sr * scale;
    im[k] = si * scale;
  }
  return { re, im };
}

// =============================================================================
// Non-Uniform FFT (MATLAB nufft / nufftn)
// =============================================================================

/**
 * 1-D Non-Uniform Discrete Fourier Transform, matching MATLAB `nufft(x, t, f)`.
 *
 * Computes `Y[j] = sum_{k=0}^{n-1} x[k] * exp(-2*pi*i * t[k] * f[j])`.
 * When `t` is omitted, defaults to `[0, 1, ..., n-1]`.
 * When `f` is omitted, defaults to `[0, 1/n, ..., (n-1)/n]`.
 * When both `t` and `f` are omitted, delegates to O(n log n) {@link fftExactFloat64}.
 *
 * @param x - Real or complex 1-D sample values
 * @param t - Optional sample locations (length `x.length`)
 * @param f - Optional query frequencies (arbitrary length `m`)
 * @returns `{ re, im }` complex spectrum at the query frequencies
 */
export function nufft(
  x: unknown,
  t?: readonly number[],
  f?: readonly number[]
): ComplexSplit<number[]> {
  const buf = unwrapComplexND('nufft', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`nufft: expected a 1-D input (got ${buf.shape.length}-D)`);
  }
  const n = buf.shape[0];
  if (n === 0) return { re: [], im: [] };

  if (t === undefined && f === undefined) {
    for (let i = 0; i < n; i++) {
      if (buf.re[i] !== buf.re[i] || buf.im[i] !== buf.im[i]) {
        return { re: new Array<number>(n).fill(NaN), im: new Array<number>(n).fill(NaN) };
      }
    }
    const spec = fftExactFloat64(buf.re, buf.im, false);
    return { re: Array.from(spec.real), im: Array.from(spec.imag) };
  }

  const tVec = t !== undefined ? unwrapRealND('nufft', t) : null;
  if (tVec !== null && (tVec.shape.length !== 1 || tVec.shape[0] !== n)) {
    throw new RangeError(`nufft: sample points t must be a 1-D vector of length ${n}`);
  }
  const fVec = f !== undefined ? unwrapRealND('nufft', f) : null;
  if (fVec !== null && fVec.shape.length !== 1) {
    throw new RangeError('nufft: query frequencies f must be a 1-D vector');
  }
  const m = fVec !== null ? fVec.shape[0] : n;
  const re = new Array<number>(m);
  const im = new Array<number>(m);
  const twoPi = 2 * Math.PI;

  for (let j = 0; j < m; j++) {
    const fj = fVec !== null ? fVec.data[j] : j / n;
    let sr = 0;
    let si = 0;
    for (let k = 0; k < n; k++) {
      const tk = tVec !== null ? tVec.data[k] : k;
      const ang = -twoPi * tk * fj;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      sr += buf.re[k] * c - buf.im[k] * s;
      si += buf.re[k] * s + buf.im[k] * c;
    }
    re[j] = sr;
    im[j] = si;
  }
  return { re, im };
}

/**
 * Multidimensional Non-Uniform Discrete Fourier Transform, matching MATLAB `nufftn(x, t, f)`.
 *
 * Computes `Y[j] = sum_{k=0}^{n-1} x[k] * exp(-2*pi*i * dot(t[k], f[j]))` for D-dimensional
 * scattered sample coordinates `t` (`n x D`) and query frequencies `f` (`m x D`).
 *
 * @param x - Real or complex sample values (length `n`)
 * @param t - Sample coordinate rows (`n x D`)
 * @param f - Query frequency rows (`m x D`)
 * @returns `{ re, im }` complex values at each query point (length `m`)
 */
export function nufftn(
  x: unknown,
  t: readonly (readonly number[])[],
  f: readonly (readonly number[])[]
): ComplexSplit<number[]> {
  const buf = unwrapComplexND('nufftn', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(
      `nufftn: expected a 1-D vector of sample values (got ${buf.shape.length}-D)`
    );
  }
  const tBuf = unwrapRealND('nufftn', t);
  const fBuf = unwrapRealND('nufftn', f);
  if (tBuf.shape.length !== 2 || fBuf.shape.length !== 2) {
    throw new RangeError('nufftn: t and f must be 2-D arrays of shape [count, dims]');
  }
  const n = buf.shape[0];
  const dims = tBuf.shape[1];
  if (tBuf.shape[0] !== n) {
    throw new RangeError(`nufftn: t must have ${n} rows matching x (got ${tBuf.shape[0]})`);
  }
  if (fBuf.shape[1] !== dims) {
    throw new RangeError(
      `nufftn: f column count (${fBuf.shape[1]}) must match t column count (${dims})`
    );
  }
  const m = fBuf.shape[0];
  const re = new Array<number>(m);
  const im = new Array<number>(m);
  const twoPi = 2 * Math.PI;

  for (let j = 0; j < m; j++) {
    const fBase = j * dims;
    let sr = 0;
    let si = 0;
    for (let k = 0; k < n; k++) {
      const tBase = k * dims;
      let dot = 0;
      for (let d = 0; d < dims; d++) dot += tBuf.data[tBase + d] * fBuf.data[fBase + d];
      const ang = -twoPi * dot;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      sr += buf.re[k] * c - buf.im[k] * s;
      si += buf.re[k] * s + buf.im[k] * c;
    }
    re[j] = sr;
    im[j] = si;
  }
  return { re, im };
}
