/**
 * Cepstral analysis:
 * - `rceps`: real cepstrum and minimum-phase reconstructed sequence (MATLAB `rceps`)
 * - `cceps`: complex cepstrum and integer circular delay `nd` (MATLAB `cceps`)
 * - `icceps`: inverse complex cepstrum (MATLAB `icceps`)
 * - `cepstrumArray`: power / real / complex cepstrum (Mathematica `CepstrumArray`)
 *
 * Built on {@link fftExactFloat64} (exact arbitrary lengths, zero power-of-two distortion).
 *
 * @packageDocumentation
 */
import { fftExactFloat64 } from './transforms/fft-core-f64.js';
import { checkNonNegInt, unwrapRealND } from './nd-fft-core.js';

/** Result of {@link rceps}: real cepstrum `y` and minimum-phase reconstruction `ym`. */
export interface RcepsResult {
  /** Real cepstrum `Re(IFFT(log(|FFT(x)|)))`. */
  y: number[];
  /** Minimum-phase sequence with the same magnitude spectrum as `x`. */
  ym: number[];
}

/** Result of {@link cceps}: complex cepstrum `xhat` and removed circular delay `nd`. */
export interface CcepsResult {
  /** Complex cepstrum of the delay-adjusted sequence. */
  xhat: number[];
  /** Number of samples of circular delay removed before taking the complex logarithm. */
  nd: number;
}

/** Cepstrum variant for {@link cepstrumArray}. */
export type CepstrumKind = 'power' | 'real' | 'complex';

/** Unwrap a phase sequence in radians (consecutive jumps > pi shifted by multiples of 2*pi). */
function unwrapRadians(phases: Float64Array): Float64Array {
  const n = phases.length;
  const out = new Float64Array(n);
  if (n === 0) return out;
  out[0] = phases[0];
  let offset = 0;
  for (let i = 1; i < n; i++) {
    let diff = phases[i] - phases[i - 1];
    if (diff > Math.PI) {
      offset -= 2 * Math.PI * Math.floor((diff + Math.PI) / (2 * Math.PI));
    } else if (diff < -Math.PI) {
      offset += 2 * Math.PI * Math.floor((-diff + Math.PI) / (2 * Math.PI));
    }
    out[i] = phases[i] + offset;
  }
  return out;
}

/**
 * Real cepstrum and minimum-phase reconstruction of a real signal, matching MATLAB
 * `[y, ym] = rceps(x)`.
 *
 * - `y = Re(IFFT(log(|FFT(x)|)))`
 * - `ym = Re(IFFT(exp(FFT(y * w))))` where `w` is the causal minimum-phase lifter window.
 *
 * @param x - Real 1-D input signal
 * @returns `{ y, ym }` real cepstrum and minimum-phase reconstructed sequence
 */
export function rceps(x: unknown): RcepsResult {
  const buf = unwrapRealND('rceps', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`rceps: expected a 1-D real vector (got ${buf.shape.length}-D)`);
  }
  const n = buf.shape[0];
  if (n === 0) return { y: [], ym: [] };

  for (let i = 0; i < n; i++) {
    if (buf.data[i] !== buf.data[i]) {
      return { y: new Array<number>(n).fill(NaN), ym: new Array<number>(n).fill(NaN) };
    }
  }

  const X = fftExactFloat64(buf.data, undefined, false);
  const logMag = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    logMag[k] = Math.log(Math.hypot(X.real[k], X.imag[k]));
  }
  const yBuf = fftExactFloat64(logMag, undefined, true).real;

  // Minimum-phase causal window
  const yw = new Float64Array(n);
  yw[0] = yBuf[0];
  const halfOdd = Math.floor((n + 1) / 2);
  for (let k = 1; k < halfOdd; k++) {
    yw[k] = 2 * yBuf[k];
  }
  if (n % 2 === 0) {
    yw[n / 2] = yBuf[n / 2];
  }

  const H = fftExactFloat64(yw, undefined, false);
  const expRe = new Float64Array(n);
  const expIm = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const e = Math.exp(H.real[k]);
    expRe[k] = e * Math.cos(H.imag[k]);
    expIm[k] = e * Math.sin(H.imag[k]);
  }
  const ymBuf = fftExactFloat64(expRe, expIm, true).real;

  return { y: Array.from(yBuf), ym: Array.from(ymBuf) };
}

/**
 * Complex cepstrum of a real signal, matching MATLAB `[xhat, nd] = cceps(x, n)`.
 *
 * Removes the integer circular sample delay `nd` estimated from the unwrapped phase
 * before taking the complex logarithm so the phase is continuous and odd-symmetric.
 * Pass `{ xhat, nd }` to {@link icceps} to reconstruct `x`.
 *
 * @param x - Real 1-D input signal
 * @param n - Optional transform length (zero-padded or cropped to `n`)
 * @returns `{ xhat, nd }` complex cepstrum and removed circular sample delay
 */
export function cceps(x: unknown, n?: number): CcepsResult {
  const buf = unwrapRealND('cceps', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`cceps: expected a 1-D real vector (got ${buf.shape.length}-D)`);
  }
  const lenOpt = checkNonNegInt('cceps', 'n', n);
  const N = lenOpt ?? buf.shape[0];
  if (N === 0) return { xhat: [], nd: 0 };

  const padded = new Float64Array(N);
  const copyLen = Math.min(buf.shape[0], N);
  for (let i = 0; i < copyLen; i++) {
    const v = buf.data[i];
    if (v !== v) return { xhat: new Array<number>(N).fill(NaN), nd: 0 };
    padded[i] = v;
  }

  const X = fftExactFloat64(padded, undefined, false);
  const rawPhases = new Float64Array(N + 1);
  for (let k = 0; k < N; k++) {
    rawPhases[k] = Math.atan2(X.imag[k], X.real[k]);
  }
  rawPhases[N] = rawPhases[0];
  const unwrapped = unwrapRadians(rawPhases);
  const nd = Math.round(-(unwrapped[N] - unwrapped[0]) / (2 * Math.PI));

  const logRe = new Float64Array(N);
  const logIm = new Float64Array(N);
  const twoPiNdOverN = (2 * Math.PI * nd) / N;
  for (let k = 0; k < N; k++) {
    logRe[k] = Math.log(Math.hypot(X.real[k], X.imag[k]));
    logIm[k] = unwrapped[k] + twoPiNdOverN * k;
  }

  const inv = fftExactFloat64(logRe, logIm, true);
  return { xhat: Array.from(inv.real), nd };
}

/**
 * Inverse complex cepstrum, matching MATLAB `icceps(xhat, nd)`.
 *
 * Reconstructs `x` from the complex cepstrum `xhat` and circular delay `nd` returned
 * by {@link cceps}.
 *
 * @param xhat - Complex cepstrum sequence
 * @param nd - Circular sample delay to restore (integer, default `0`)
 * @returns Reconstructed real signal
 */
export function icceps(xhat: unknown, nd: number = 0): number[] {
  if (typeof nd !== 'number') {
    throw new TypeError(`icceps: nd must be an integer (got ${typeof nd})`);
  }
  if (!Number.isInteger(nd)) {
    throw new RangeError(`icceps: nd must be an integer (got ${nd})`);
  }
  const buf = unwrapRealND('icceps', xhat);
  if (buf.shape.length !== 1) {
    throw new RangeError(`icceps: expected a 1-D real vector (got ${buf.shape.length}-D)`);
  }
  const N = buf.shape[0];
  if (N === 0) return [];

  for (let i = 0; i < N; i++) {
    if (buf.data[i] !== buf.data[i]) return new Array<number>(N).fill(NaN);
  }

  const Xhat = fftExactFloat64(buf.data, undefined, false);
  const expRe = new Float64Array(N);
  const expIm = new Float64Array(N);
  for (let k = 0; k < N; k++) {
    const e = Math.exp(Xhat.real[k]);
    expRe[k] = e * Math.cos(Xhat.imag[k]);
    expIm[k] = e * Math.sin(Xhat.imag[k]);
  }
  const y = fftExactFloat64(expRe, expIm, true).real;
  const shift = ((nd % N) + N) % N;
  if (shift === 0) return Array.from(y);

  const out = new Array<number>(N);
  for (let i = 0; i < N; i++) {
    out[i] = y[(i - shift + N) % N];
  }
  return out;
}

/**
 * Cepstrum array, matching Mathematica `CepstrumArray[data]`.
 *
 * - `'power'` (default): power cepstrum `|IFFT(log(|FFT(x)|^2))|^2`
 * - `'real'`: real cepstrum `Re(IFFT(log(|FFT(x)|)))` (same as `rceps(x).y`)
 * - `'complex'`: complex cepstrum `cceps(x).xhat`
 *
 * @param x - Real 1-D input signal
 * @param kind - Cepstrum variant (`'power'` | `'real'` | `'complex'`, default `'power'`)
 * @returns Cepstrum values of length `x.length`
 */
export function cepstrumArray(x: unknown, kind: CepstrumKind = 'power'): number[] {
  if (kind !== 'power' && kind !== 'real' && kind !== 'complex') {
    throw new RangeError(
      `cepstrumArray: kind must be 'power', 'real', or 'complex' (got ${String(kind)})`
    );
  }
  if (kind === 'real') return rceps(x).y;
  if (kind === 'complex') return cceps(x).xhat;

  const buf = unwrapRealND('cepstrumArray', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`cepstrumArray: expected a 1-D real vector (got ${buf.shape.length}-D)`);
  }
  const n = buf.shape[0];
  if (n === 0) return [];
  for (let i = 0; i < n; i++) {
    if (buf.data[i] !== buf.data[i]) return new Array<number>(n).fill(NaN);
  }
  const X = fftExactFloat64(buf.data, undefined, false);
  const logPow = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const p = X.real[k] * X.real[k] + X.imag[k] * X.imag[k];
    logPow[k] = Math.log(p);
  }
  const inv = fftExactFloat64(logPow, undefined, true);
  const out = new Array<number>(n);
  for (let k = 0; k < n; k++) {
    out[k] = inv.real[k] * inv.real[k] + inv.imag[k] * inv.imag[k];
  }
  return out;
}
