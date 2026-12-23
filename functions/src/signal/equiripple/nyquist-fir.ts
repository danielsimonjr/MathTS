/**
 * Nyquist and half-band FIR filters, interpolation filters, and two-channel FIR filter banks:
 * `firnyquist`, `firhalfband`, `fireqint` and `firpr2chfb`.
 *
 * @packageDocumentation
 */
import { fir1 } from '../filters/fir-design-extra.js';
import type { FirWindowSpec } from '../filters/filter-design.js';
import {
  checkOptions,
  integerInRange,
  finiteSignal,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { minimaxAmplitude } from './amplitude-minimax.js';
import { firgr, smallestOrder, type EquirippleFir, type FirOrder } from './firgr.js';
import { firminphase } from './minimum-phase-factor.js';
import { monotoneRoot } from './root-bracket.js';

/** Options for {@link firnyquist}. */
export interface FirnyquistOptions {
  /** Largest stopband ripple; needed with `'minorder'`. */
  ripple?: number;
  /** How fast the stopband ripple falls, in dB per unit of `f` (a fraction of Nyquist; default 0). */
  decay?: number;
  /** Raise the amplitude so that it is nowhere negative (default `false`). */
  nonnegative?: boolean;
  /** Return the minimum-phase factor; the order `n` then is that of the factor (default `false`). */
  minphase?: boolean;
}

function openInterval(fn: string, name: string, value: unknown, hi: number): number {
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!(value > 0 && value < hi)) {
    throw new RangeError(`${fn}: ${name} must be between 0 and ${hi} (got ${value})`);
  }
  return value;
}

/** Nyquist filter of even order with the smallest stopband ripple from the frequency `stop` on. */
function nyquistFilter(
  fn: string,
  n: number,
  l: number,
  stop: number,
  decay: number,
  nonnegative: boolean
): { h: number[]; ripple: number } {
  const fixed = new Map<number, number>([[0, 1 / l]]);
  for (let d = l; d <= n / 2; d += l) fixed.set(d, 0);
  const s = minimaxAmplitude(fn, {
    order: n,
    fixed,
    bands: [
      { from: stop, to: 1, desired: () => 0, weight: (f) => 10 ** ((decay * (f - stop)) / 20) },
    ],
  });
  const ripple = s.ripples[0];
  if (!nonnegative) return { h: s.h, ripple };
  // A higher centre tap raises the amplitude and keeps the zeros of the impulse response.
  const h = s.h.slice();
  h[n / 2] += ripple;
  const scale = 1 / (1 + l * ripple);
  return { h: h.map((v) => v * scale), ripple: 2 * ripple * scale };
}

/** Orders that end in a nonzero tap: a multiple of `l` samples from the centre holds a zero. */
function usefulHalf(half: number, l: number): boolean {
  return half % l !== 0;
}

/**
 * Lowpass Nyquist (`l`-band) FIR filter with an equiripple stopband, matching MATLAB
 * `firnyquist(n, l, r)`. Every `l`-th sample of the impulse response about the centre is 0, and the
 * centre is `1 / l`, so an interpolator with this filter keeps the input samples.
 *
 * @param n - Filter order, even; or `'minorder'` with `ripple`
 * @param l - Band: the amplitude is 1/2 at `1 / l` for a symmetric transition
 * @param r - Roll-off in `(0, 1)`: the stopband starts at `(1 + r) / l` of the Nyquist frequency
 * @param opts - {@link FirnyquistOptions}
 * @returns Filter with the passband gain 1. With `minphase` it is `h` with `conv(h, flip(h))` a
 *   Nyquist filter of the order `2 n`
 */
export function firnyquist(
  n: number | 'minorder',
  l: number,
  r: number,
  opts?: FirnyquistOptions
): number[] {
  return nyquistDesign('firnyquist', n, l, r, opts);
}

function nyquistDesign(
  fn: string,
  n: number | 'minorder',
  l: number,
  r: number,
  opts?: FirnyquistOptions
): number[] {
  const o = checkOptions(fn, opts, ['ripple', 'decay', 'nonnegative', 'minphase']);
  integerInRange(fn, 'l', l, 2, 1000);
  openInterval(fn, 'the roll-off r', r, 1);
  const stop = (1 + r) / l;
  if (!(stop < 1))
    throw new RangeError(`${fn}: the stopband must start below the Nyquist frequency`);
  const decay = o.decay ?? 0;
  if (typeof decay !== 'number' || !(decay >= 0) || !(decay < 1000)) {
    throw new RangeError(`${fn}: decay must be a non-negative number (got ${String(decay)})`);
  }
  const minphase = o.minphase ?? false;
  const nonnegative = minphase || (o.nonnegative ?? false);
  const design = (half: number): { h: number[]; ripple: number } =>
    nyquistFilter(fn, 2 * half, l, stop, decay, nonnegative);
  const finish = (h: number[]): number[] => (minphase ? firminphase(h) : h);

  if (n !== 'minorder') {
    integerInRange(fn, 'n', n, 1, minphase ? 250 : 1000);
    if (!minphase && n % 2 !== 0)
      throw new RangeError(`${fn}: the order n must be even (got ${n})`);
    return finish(design(minphase ? n : n / 2).h);
  }
  const limit = openInterval(fn, 'ripple', o.ripple, 1);
  // The factor has the square root of the amplitude.
  const target = minphase ? limit * limit : limit;
  return smallestOrder(fn, 2 * l, 1, 1, (half) => {
    const s = design(usefulHalf(half, l) ? half : half - 1);
    return s.ripple <= target * (1 + 1e-9) ? finish(s.h) : undefined;
  });
}

/** Options for {@link firhalfband}. */
export interface FirhalfbandOptions {
  /** End of the passband as a fraction of the Nyquist frequency, below 0.5. */
  passband?: number;
  /** Ripple of both bands: with an order and no `passband`, the widest passband is found. */
  ripple?: number;
  /** Window for a design by the window method, in place of `passband`. */
  window?: FirWindowSpec;
  /** Highpass filter (default `false`). */
  high?: boolean;
  /** Minimum-phase filter `h` for which `conv(h, flip(h))` is a half-band filter. */
  minphase?: boolean;
}

/**
 * Half-band FIR filter, matching MATLAB `firhalfband(n, fp)`, `firhalfband(n, win)`,
 * `firhalfband(n, dev, 'dev')` and `firhalfband('minorder', fp, dev)`.
 *
 * Except at the centre, every second tap is 0, and the amplitudes at `f` and `1 - f` add up to 1. So
 * the ripples of both bands are equal.
 *
 * @param n - Filter order with `n / 2` odd (odd `n` with `minphase`); or `'minorder'`
 * @param opts - {@link FirhalfbandOptions}: give `passband`, `ripple` or `window` for a fixed order,
 *   and `passband` and `ripple` for the smallest order
 * @example
 * firhalfband('minorder', { passband: 0.4, ripple: 0.001 });
 */
export function firhalfband(n: number | 'minorder', opts: FirhalfbandOptions): number[] {
  const fn = 'firhalfband';
  const o = checkOptions(fn, opts, ['passband', 'ripple', 'window', 'high', 'minphase']);
  const minphase = o.minphase ?? false;
  const search = n === 'minorder';
  if (!search) {
    integerInRange(fn, 'n', n, 1, 1000);
    if (minphase ? n % 2 !== 1 : n % 4 !== 2) {
      throw new RangeError(
        minphase
          ? `${fn}: the order of a minimum-phase filter must be odd (got ${n})`
          : `${fn}: half the order must be an odd integer (got n = ${n})`
      );
    }
  }
  const { passband, ripple, window } = o;
  if (search ? passband === undefined || ripple === undefined : false) {
    throw new TypeError(`${fn}: the smallest order needs passband and ripple`);
  }
  if (!search && [passband, ripple, window].filter((v) => v !== undefined).length !== 1) {
    throw new TypeError(`${fn}: give one of passband, ripple and window for a fixed order`);
  }
  const edge = (fp: number): number => 1 - 2 * openInterval(fn, 'passband', fp, 0.5);
  let h: number[];
  if (search) {
    h = nyquistDesign(fn, 'minorder', 2, edge(passband ?? NaN), { ripple, minphase });
  } else if (window !== undefined) {
    if (minphase) throw new RangeError(`${fn}: a window design has no minimum-phase form`);
    h = fir1(n, 0.5, 'low', window);
    const sum = h.reduce((s, v, i) => s + ((i - n / 2) % 2 === 0 ? 0 : v), 0);
    h = h.map((v, i) => (i === n / 2 ? 0.5 : (i - n / 2) % 2 === 0 ? 0 : (0.5 * v) / sum));
  } else if (passband !== undefined) {
    h = nyquistDesign(fn, n, 2, edge(passband), { minphase });
  } else {
    const limit = openInterval(fn, 'ripple', ripple, 1);
    h = nyquistDesign(fn, n, 2, edge(widestPassband(fn, n, limit, minphase)), { minphase });
  }
  if (o.high !== true) return h;
  // Shift by the Nyquist frequency; the sign keeps the centre tap positive.
  const centre = minphase ? 0 : h.length >> 1;
  return h.map((v, i) => ((i - centre) % 2 === 0 ? v : -v));
}

/** Passband edge at which the half-band filter of order `n` has the ripple `limit`. */
function widestPassband(fn: string, n: number, limit: number, minphase: boolean): number {
  const half = minphase ? n : n / 2;
  const target = minphase ? limit * limit : limit;
  const g = (fp: number): number =>
    Math.log(nyquistFilter(fn, 2 * half, 2, 1 - fp, 0, minphase).ripple / target);
  const edge = monotoneRoot(g, [0.01, 0.499], 0.4, 0.05, 1e-12);
  if (edge === undefined) {
    throw new RangeError(`${fn}: a filter of the order ${n} cannot have the ripple ${limit}`);
  }
  return edge;
}

/** Options for {@link fireqint}. */
export interface FireqintOptions {
  /**
   * Weights of the passband and of each stopband; for a smallest order, their largest ripples. The
   * stopbands lie about the multiples of the input sampling rate; there are `floor(l / 2)`.
   */
  w?: SignalInput;
}

/**
 * Equiripple FIR filter for an interpolator, matching MATLAB `fireqint(n, l, alpha, w)`. The
 * passband has the gain `l`. The filter stops only the images of the input spectrum, and leaves the
 * bands between them free.
 *
 * @param n - Filter order, or `'minorder'`, `'mineven'` or `'minodd'` with ripples `w`
 * @param l - Interpolation factor, at least 2
 * @param alpha - Bandwidth of the input as a fraction of its Nyquist frequency, in `(0, 1)`
 * @param opts - {@link FireqintOptions}
 */
export function fireqint(
  n: FirOrder,
  l: number,
  alpha: number,
  opts?: FireqintOptions
): EquirippleFir {
  const fn = 'fireqint';
  const o = checkOptions(fn, opts, ['w']);
  integerInRange(fn, 'l', l, 2, 1000);
  openInterval(fn, 'alpha', alpha, 1);
  const f = [0, alpha / l];
  const a = [l, l];
  for (let k = 1; 2 * k <= l; k++) {
    f.push((2 * k - alpha) / l, Math.min(1, (2 * k + alpha) / l));
    a.push(0, 0);
  }
  const count = f.length / 2;
  const w = o.w === undefined ? undefined : finiteSignal(fn, o.w, 'w', count);
  if (w !== undefined && w.length !== count) {
    throw new RangeError(`${fn}: w must have ${count} entries, for the passband and each stopband`);
  }
  if (typeof n === 'string' && w === undefined) {
    throw new TypeError(`${fn}: a smallest order needs the ripples w`);
  }
  return firgr(n, f, a, w);
}

/** Two-channel filter bank of {@link firpr2chfb}. */
export interface TwoChannelBank {
  /** Analysis lowpass filter. */
  h0: number[];
  /** Analysis highpass filter. */
  h1: number[];
  /** Synthesis lowpass filter. */
  g0: number[];
  /** Synthesis highpass filter. */
  g1: number[];
}

/**
 * Orthogonal two-channel FIR filter bank with perfect reconstruction, matching MATLAB
 * `[h0, h1, g0, g1] = firpr2chfb(n, fp)`.
 *
 * `h0` is the minimum-phase factor of a half-band filter with an equiripple stopband (Smith and
 * Barnwell). The other filters are `h1[k] = (-1)^k h0[n - k]`, `g0[k] = 2 h0[n - k]` and `g1[k] = 2
 * h1[n - k]`, so `|H0|² + |H1|² = 1`, and the bank only delays its input by `n` samples.
 *
 * @param n - Order of the filters, odd; or `'minorder'` with `ripple`
 * @param fp - End of the passband of `h0`, below 0.5
 * @param ripple - Largest stopband ripple of `h0` for the smallest order
 */
export function firpr2chfb(n: number | 'minorder', fp: number, ripple?: number): TwoChannelBank {
  const fn = 'firpr2chfb';
  if (n !== 'minorder') {
    integerInRange(fn, 'n', n, 1, 250);
    if (n % 2 !== 1) throw new RangeError(`${fn}: the order n must be odd (got ${n})`);
    if (ripple !== undefined) throw new RangeError(`${fn}: ripple is for 'minorder' only`);
  }
  const r = 1 - 2 * openInterval(fn, 'fp', fp, 0.5);
  const h0 = nyquistDesign(fn, n, 2, r, { minphase: true, ripple });
  const flipped = h0.slice().reverse();
  const h1 = flipped.map((v, k) => (k % 2 === 0 ? v : -v));
  return {
    h0,
    h1,
    g0: flipped.map((v) => 2 * v),
    g1: h1
      .slice()
      .reverse()
      .map((v) => 2 * v),
  };
}
