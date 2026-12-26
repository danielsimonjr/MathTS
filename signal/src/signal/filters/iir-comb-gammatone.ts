/**
 * Comb and gammatone filters (`iircomb`, `gammatone`) and the bandstop order objective
 * (`bandStopObj`), matching `scipy.signal.iircomb`, `gammatone` and `band_stop_obj`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertAllocSize } from '../../shared/limits.js';
import { ellipticKScalar } from '@danielsimonjr/mathts-core/special';
import { cAdd, cDiv, cMul, cScale, type BaFilter, type RealVec } from './filter-transforms.js';

/** Options for {@link iircomb}. */
export interface IircombOptions {
  /** Filter type: `'notch'` (default) or `'peak'`. */
  ftype?: 'notch' | 'peak';
  /** Sampling frequency (default `2`, so frequencies are fractions of Nyquist). */
  fs?: number;
  /** Put a notch or peak at frequency zero (default `false`). */
  passZero?: boolean;
  /**
   * Attenuation in dB at which the bandwidth `w0 / Q` is measured, as in MATLAB `iircomb(n, bw, ab)`
   * (default `10 log10(2)`, the -3 dB width).
   */
  ab?: number;
}

/** Options for {@link gammatone}. */
export interface GammatoneOptions {
  /** Order of the FIR filter, 1 to 24 (default `4`; FIR only). */
  order?: number;
  /** Length of the FIR filter (default `max(floor(0.015 fs), 15)`; FIR only). */
  numtaps?: number;
  /** Sampling frequency (default `2`). */
  fs?: number;
}

function finite(fn: string, name: string, v: unknown): number {
  if (typeof v !== 'number')
    throw new TypeError(`${fn}: ${name} must be a number (got ${typeof v})`);
  if (!Number.isFinite(v)) throw new RangeError(`${fn}: ${name} must be finite (got ${v})`);
  return v;
}

function positive(fn: string, name: string, v: unknown): number {
  const x = finite(fn, name, v);
  if (x <= 0) throw new RangeError(`${fn}: ${name} must be positive (got ${x})`);
  return x;
}

/**
 * Design an IIR comb filter with notches or peaks at multiples of `w0`, matching
 * `scipy.signal.iircomb(w0, Q, ftype='notch', fs=2.0, pass_zero=False)`.
 *
 * @param w0 - Fundamental frequency, `0 < w0 < fs / 2`; `fs` must be an integer multiple of it
 * @param Q - Quality factor: `w0` divided by the -3 dB bandwidth
 * @param ftypeOrOpts - `'notch'` (default), `'peak'`, or `{ ftype?, fs?, passZero?, ab? }`
 * @param fs - Sampling frequency when the third argument is a type (default `2`)
 * @param opts - `{ passZero? }` when the third argument is a type
 * @returns `{ b, a }`, each of length `fs / w0 + 1`
 * @example
 * const { b, a } = iircomb(20, 30, 'notch', 200);
 */
export function iircomb(
  w0: number,
  Q: number,
  ftypeOrOpts?: 'notch' | 'peak' | IircombOptions,
  fs?: number,
  opts?: { passZero?: boolean }
): BaFilter {
  const o: IircombOptions =
    typeof ftypeOrOpts === 'object' && ftypeOrOpts !== null
      ? ftypeOrOpts
      : { ftype: ftypeOrOpts, fs, passZero: opts?.passZero };
  const type = o.ftype ?? 'notch';
  if (type !== 'notch' && type !== 'peak') {
    throw new RangeError(`iircomb: ftype must be 'notch' or 'peak' (got ${String(type)})`);
  }
  const rate = positive('iircomb', 'fs', o.fs ?? 2);
  const f0 = finite('iircomb', 'w0', w0);
  const q = positive('iircomb', 'Q', Q);
  if (!(f0 > 0 && f0 < rate / 2)) {
    throw new RangeError(`iircomb: w0 must be between 0 and ${rate / 2} (Nyquist, got ${f0})`);
  }
  const N = Math.round(rate / f0);
  if (Math.abs(f0 - rate / N) / rate > 1e-14) {
    throw new RangeError('iircomb: fs must be an integer multiple of w0');
  }
  assertAllocSize('iircomb', [N + 1]);
  // Orfanidis, Introduction to Signal Processing, eqs. 11.5.1, 11.5.3 and 11.5.4 at -3 dB.
  const bandwidth = (2 * Math.PI * f0) / rate / q;
  let beta = Math.tan((N * bandwidth) / 4);
  if (o.ab !== undefined) {
    const gb = 10 ** (-positive('iircomb', 'ab', o.ab) / 20);
    const ratio = Math.sqrt((1 - gb) * (1 + gb)) / gb;
    beta *= type === 'notch' ? ratio : 1 / ratio;
  }
  const [G0, G] = type === 'notch' ? [1, 0] : [0, 1];
  const sign = (type === 'peak') === (o.passZero ?? false) ? -1 : 1;
  const b = new Array<number>(N + 1).fill(0);
  const a = new Array<number>(N + 1).fill(0);
  b[0] = (G0 + G * beta) / (1 + beta);
  b[N] = (sign * (G0 - G * beta)) / (1 + beta);
  a[0] = 1;
  a[N] = (sign * (1 - beta)) / (1 + beta);
  return { b, a };
}

/**
 * Design a gammatone filter, a model of the human auditory filter, matching
 * `scipy.signal.gammatone(freq, ftype, order=None, numtaps=None, fs=None)`.
 *
 * `'fir'` samples the gammatone impulse response. `'iir'` is Slaney's fourth-order digital filter
 * with five numerator and nine denominator coefficients. The bandwidth is `1.019 ERB(freq)`.
 *
 * @param freq - Center frequency, `0 < freq < fs / 2` (in Hz for a meaningful bandwidth)
 * @param ftype - `'fir'` or `'iir'`
 * @param opts - `{ order?, numtaps?, fs? }`
 * @returns `{ b, a }`
 * @throws RangeError if `order` or `numtaps` is given for `'iir'`, where they have no meaning
 * @example
 * const { b, a } = gammatone(440, 'iir', { fs: 16000 });
 */
export function gammatone(
  freq: number,
  ftype: 'fir' | 'iir',
  opts: GammatoneOptions = {}
): BaFilter {
  const fs = positive('gammatone', 'fs', opts.fs ?? 2);
  const f = finite('gammatone', 'freq', freq);
  if (!(f > 0 && f < fs / 2)) {
    throw new RangeError(`gammatone: freq must be between 0 and ${fs / 2} (Nyquist, got ${f})`);
  }
  const erb = f / 9.26449 + 24.7;
  if (ftype === 'fir') {
    const order = opts.order ?? 4;
    if (typeof order !== 'number' || !Number.isInteger(order) || order < 1 || order > 24) {
      throw new RangeError(
        `gammatone: order must be an integer from 1 to 24 (got ${String(order)})`
      );
    }
    const numtaps = opts.numtaps ?? Math.max(Math.trunc(fs * 0.015), 15);
    if (typeof numtaps !== 'number' || !Number.isInteger(numtaps) || numtaps < 1) {
      throw new RangeError(
        `gammatone: numtaps must be a positive integer (got ${String(numtaps)})`
      );
    }
    assertAllocSize('gammatone', [numtaps]);
    const bw = 1.019 * erb;
    let factorial = 1;
    for (let i = 2; i < order; i++) factorial *= i;
    const scale = (2 * Math.pow(2 * Math.PI * bw, order)) / factorial / fs;
    const b = Array.from({ length: numtaps }, (_, i) => {
      const t = i / fs;
      return (
        scale *
        Math.pow(t, order - 1) *
        Math.exp(-2 * Math.PI * bw * t) *
        Math.cos(2 * Math.PI * f * t)
      );
    });
    return { b, a: [1] };
  }
  if (ftype !== 'iir') {
    throw new RangeError(`gammatone: ftype must be 'fir' or 'iir' (got ${String(ftype)})`);
  }
  if (opts.order !== undefined || opts.numtaps !== undefined) {
    throw new RangeError("gammatone: order and numtaps apply to ftype 'fir' only");
  }
  const T = 1 / fs;
  const bwT = 2 * Math.PI * 1.019 * erb * T;
  const fr = 2 * Math.PI * f * T;
  const cos = Math.cos(fr);
  const sin = Math.sin(fr);
  const e1 = new Complex(cos, sin);
  const e2 = new Complex(Math.cos(2 * fr), Math.sin(2 * fr));
  const g1 = cScale(e2, -2 * T);
  const g2 = cScale(e1, 2 * Math.exp(-bwT) * T);
  const g3 = Math.sqrt(3 + 2 ** 1.5) * sin;
  const g4 = Math.sqrt(3 - 2 ** 1.5) * sin;
  let gain = new Complex(1, 0);
  for (const c of [cos - g4, cos + g4, cos - g3, cos + g3]) {
    gain = cMul(gain, cAdd(g1, cScale(g2, c)));
  }
  const d1 = cAdd(
    new Complex(-2 / Math.exp(2 * bwT) + 2 / Math.exp(bwT), 0),
    cScale(e2, -2 + 2 / Math.exp(bwT))
  );
  const d2 = cMul(d1, d1);
  gain = cDiv(gain, cMul(d2, d2));
  const g = Math.hypot(gain.re, gain.im);
  const T4 = T ** 4 / g;
  const decay = (n: number): number => Math.exp(-n * bwT);
  const c2 = Math.cos(2 * fr);
  const c3 = Math.cos(3 * fr);
  const c4 = Math.cos(4 * fr);
  return {
    b: [
      T4,
      -4 * T4 * cos * decay(1),
      6 * T4 * c2 * decay(2),
      -4 * T4 * c3 * decay(3),
      T4 * c4 * decay(4),
    ],
    a: [
      1,
      -8 * cos * decay(1),
      4 * (4 + 3 * c2) * decay(2),
      -8 * (6 * cos + c3) * decay(3),
      2 * (18 + 16 * c2 + c4) * decay(4),
      -8 * (6 * cos + c3) * decay(5),
      4 * (4 + 3 * c2) * decay(6),
      -8 * cos * decay(7),
      decay(8),
    ],
  };
}

/** Filter family of {@link bandStopObj}. */
export type BandStopFamily = 'butter' | 'cheby' | 'ellip';

/**
 * Order (not rounded) of an analog bandstop filter as a function of one passband edge, matching
 * `scipy.signal.band_stop_obj(wp, ind, passb, stopb, gpass, gstop, type)`.
 *
 * The order estimators minimize this function to find the passband edges with the lowest order.
 *
 * @param wp - Trial value of the passband edge `passb[ind]`
 * @param ind - Which edge `wp` replaces: `0` or `1`
 * @param passb - Passband edges `[low, high]`
 * @param stopb - Stopband edges `[low, high]`
 * @param gpass - Largest loss in the passband (dB)
 * @param gstop - Smallest attenuation in the stopband (dB)
 * @param type - `'butter'`, `'cheby'` or `'ellip'`
 * @returns Filter order as a real number; it has no meaning (and can be `NaN`, as in SciPy) when
 *   `wp` puts a passband edge inside the stopband
 */
export function bandStopObj(
  wp: number,
  ind: 0 | 1,
  passb: RealVec,
  stopb: RealVec,
  gpass: number,
  gstop: number,
  type: BandStopFamily
): number {
  const fn = 'bandStopObj';
  const pass = numberVector(fn, passb);
  const stop = numberVector(fn, stopb);
  if (pass.length !== 2 || stop.length !== 2) {
    throw new RangeError(`${fn}: passb and stopb must each hold two edges`);
  }
  if (ind !== 0 && ind !== 1)
    throw new RangeError(`${fn}: ind must be 0 or 1 (got ${String(ind)})`);
  positive(fn, 'gpass', gpass);
  positive(fn, 'gstop', gstop);
  if (gpass > gstop) throw new RangeError(`${fn}: gpass must not exceed gstop`);
  pass[ind] = finite(fn, 'wp', wp);
  if (![...pass, ...stop].every(Number.isFinite)) {
    throw new RangeError(`${fn}: band edges must be finite`);
  }
  const nat = Math.min(
    ...stop.map((s) => Math.abs((s * (pass[0] - pass[1])) / (s * s - pass[0] * pass[1])))
  );
  const ratio = (Math.pow(10, 0.1 * gstop) - 1) / (Math.pow(10, 0.1 * gpass) - 1);
  if (type === 'butter') return Math.log10(ratio) / (2 * Math.log10(nat));
  if (type === 'cheby') return Math.acosh(Math.sqrt(ratio)) / Math.acosh(nat);
  if (type === 'ellip') {
    const m0 = 1 / (nat * nat);
    const m1 = 1 / ratio;
    return (
      (ellipticKScalar(m0) * ellipticKScalar(1 - m1)) /
      (ellipticKScalar(1 - m0) * ellipticKScalar(m1))
    );
  }
  throw new RangeError(`${fn}: type must be 'butter', 'cheby' or 'ellip' (got ${String(type)})`);
}
