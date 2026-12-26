/**
 * FIR filters for rate changes and delays: `designMultirateFIR`, `designHalfbandFIR` and
 * `designFracDelayFIR`.
 *
 * @packageDocumentation
 */
import { firhalfband } from '../equiripple/nyquist-fir.js';
import { kaiserBeta, resolveFirWindow } from '../filters/filter-design.js';
import { besselIScalar } from '@danielsimonjr/mathts-core/special';
import {
  checkOptions,
  integerInRange,
  oneOf,
  positiveNumber,
} from '../spectral/spectral-options.js';
import { exactSinc } from '../wavelets/bandlimited-wavelets.js';

/** Options for {@link designMultirateFIR}. */
export interface MultirateFirOptions {
  /** Half the length of each polyphase branch (default 12). */
  halfPolyphaseLength?: number;
  /** Attenuation of the stopband in dB (default 80). */
  stopbandAttenuation?: number;
}

/**
 * Lowpass Nyquist filter for a rate change by `l / m`, matching MATLAB `designMultirateFIR(L, M, P,
 * Astop)`: a sinc function with a Kaiser window, the cutoff `min(1/l, 1/m)` and the gain `l`.
 *
 * With `m = 1` the filter keeps the input samples of an interpolator. {@link upfirdn} applies it.
 *
 * @param l - Interpolation factor
 * @param m - Decimation factor (default 1)
 * @param opts - {@link MultirateFirOptions}
 * @returns `2 p max(l, m) + 1` coefficients, with `l / m` in lowest terms
 */
export function designMultirateFIR(l: number, m = 1, opts?: MultirateFirOptions): number[] {
  const fn = 'designMultirateFIR';
  const o = checkOptions(fn, opts, ['halfPolyphaseLength', 'stopbandAttenuation']);
  integerInRange(fn, 'l', l, 1, 100000);
  integerInRange(fn, 'm', m, 1, 100000);
  const p = integerInRange(fn, 'halfPolyphaseLength', o.halfPolyphaseLength ?? 12, 1, 1000);
  const attenuation = positiveNumber(fn, 'stopbandAttenuation', o.stopbandAttenuation ?? 80);
  let [a, b] = [l, m];
  while (b !== 0) [a, b] = [b, a % b];
  const [up, r] = [l / a, Math.max(l, m) / a];
  if (r === 1) return [1];
  const half = p * r;
  const w = resolveFirWindow(fn, 2 * half + 1, ['kaiser', kaiserBeta(attenuation)]);
  return w.map((v, i) => (up / r) * exactSinc((i - half) / r) * v);
}

/** Options for {@link designHalfbandFIR}. */
export interface HalfbandFirOptions {
  /** Filter order with `filterOrder / 2` odd. Without it the smallest order is found. */
  filterOrder?: number;
  /** Width of the transition about half the Nyquist frequency, as a fraction of the latter. */
  transitionWidth?: number;
  /** Attenuation of the stopband in dB. */
  stopbandAttenuation?: number;
  /** `'equiripple'` (default), or `'kaiser'` for a Kaiser window with `filterOrder`. */
  designMethod?: 'equiripple' | 'kaiser';
  /** `'lowpass'` (default) or `'highpass'`. */
  passband?: 'lowpass' | 'highpass';
}

/**
 * Half-band FIR filter, matching MATLAB `designHalfbandFIR(Name = Value)`. Two of `filterOrder`,
 * `transitionWidth` and `stopbandAttenuation` determine an equiripple filter; the default is the
 * smallest order for a transition of 0.1 and an attenuation of 80 dB.
 *
 * @param opts - {@link HalfbandFirOptions}
 * @returns Filter coefficients
 */
export function designHalfbandFIR(opts?: HalfbandFirOptions): number[] {
  const fn = 'designHalfbandFIR';
  const o = checkOptions(fn, opts, [
    'filterOrder',
    'transitionWidth',
    'stopbandAttenuation',
    'designMethod',
    'passband',
  ]);
  const method = oneOf(fn, 'designMethod', o.designMethod ?? 'equiripple', [
    'equiripple',
    'kaiser',
  ]);
  const high =
    oneOf(fn, 'passband', o.passband ?? 'lowpass', ['lowpass', 'highpass']) === 'highpass';
  const order = o.filterOrder;
  if (
    order !== undefined &&
    o.transitionWidth !== undefined &&
    o.stopbandAttenuation !== undefined
  ) {
    throw new TypeError(
      `${fn}: give at most two of filterOrder, transitionWidth and stopbandAttenuation`
    );
  }
  const passband = (): number =>
    0.5 - positiveNumber(fn, 'transitionWidth', o.transitionWidth ?? 0.1) / 2;
  const db = positiveNumber(fn, 'stopbandAttenuation', o.stopbandAttenuation ?? 80);
  const ripple = 10 ** (-db / 20);
  if (method === 'kaiser') {
    if (order === undefined || o.transitionWidth !== undefined) {
      throw new TypeError(`${fn}: the method 'kaiser' takes filterOrder and stopbandAttenuation`);
    }
    return firhalfband(order, { window: ['kaiser', kaiserBeta(db)], high });
  }
  if (order === undefined) return firhalfband('minorder', { passband: passband(), ripple, high });
  if (o.stopbandAttenuation !== undefined) return firhalfband(order, { ripple, high });
  return firhalfband(order, { passband: passband(), high });
}

/** Options for {@link designFracDelayFIR}. */
export interface FracDelayOptions {
  /** Number of taps (default 50, or what `bandwidth` needs). */
  filterLength?: number;
  /** Frequency up to which the error stays within the ripple, as a fraction of Nyquist. */
  bandwidth?: number;
  /** Largest error in the band in dB, as an attenuation (default 60). */
  stopbandAttenuation?: number;
}

/** A fractional delay filter. */
export interface FracDelayFilter {
  /** Filter coefficients; the total delay is `latency + delay` samples. */
  h: number[];
  /** Integer part of the delay. */
  latency: number;
  /** Frequency up to which the filter is within the ripple of the ideal delay. */
  bandwidth: number;
}

/**
 * FIR filter that delays by a fraction of a sample, matching MATLAB `[h, i0, bw] =
 * designFracDelayFIR(fd, N)`: the sinc function of an ideal delay, times a Kaiser window that is
 * delayed with it.
 *
 * @param delay - Delay in `[0, 1)` samples
 * @param opts - {@link FracDelayOptions}: `filterLength`, or `bandwidth` for the smallest length
 */
export function designFracDelayFIR(delay: number, opts?: FracDelayOptions): FracDelayFilter {
  const fn = 'designFracDelayFIR';
  const o = checkOptions(fn, opts, ['filterLength', 'bandwidth', 'stopbandAttenuation']);
  if (typeof delay !== 'number') throw new TypeError(`${fn}: delay must be a number`);
  if (!(delay >= 0 && delay < 1)) {
    throw new RangeError(`${fn}: delay must be in [0, 1) (got ${delay})`);
  }
  const db = positiveNumber(fn, 'stopbandAttenuation', o.stopbandAttenuation ?? 60);
  const ripple = 10 ** (-db / 20);
  // The error of the window method is that of a band edge at the Nyquist frequency; both sides of
  // it overlap, which doubles the ripple of the window.
  const beta = kaiserBeta(db + 6);
  const design = (length: number): FracDelayFilter => {
    if (delay === 0) {
      const h = new Array<number>(length).fill(0);
      h[(length - 1) >> 1] = 1;
      return { h, latency: (length - 1) >> 1, bandwidth: 1 };
    }
    const latency = Math.max(0, (length >> 1) - 1);
    // Half width of the window: it reaches 0 outside the taps for every delay.
    const half = Math.max(latency + 1, length - latency - 1);
    const h = Array.from({ length }, (_, k) => {
      const t = k - latency - delay;
      const u = t / half;
      return Math.abs(u) >= 1
        ? 0
        : (exactSinc(t) * besselIScalar(0, beta * Math.sqrt(1 - u * u))) / besselIScalar(0, beta);
    });
    const sum = h.reduce((s, v) => s + v, 0);
    const taps = h.map((v) => v / sum);
    return { h: taps, latency, bandwidth: delayBandwidth(taps, latency + delay, ripple) };
  };
  if (o.bandwidth === undefined) {
    return design(integerInRange(fn, 'filterLength', o.filterLength ?? 50, 2, 10000));
  }
  if (o.filterLength !== undefined) {
    throw new TypeError(`${fn}: give either filterLength or bandwidth`);
  }
  const target = positiveNumber(fn, 'bandwidth', o.bandwidth);
  if (!(target < 1)) throw new RangeError(`${fn}: bandwidth must be below 1 (got ${target})`);
  for (
    let length = 2;
    length <= 10000;
    length = length < 64 ? length + 2 : 2 * Math.ceil(length * 0.55)
  ) {
    const filter = design(length);
    if (filter.bandwidth < target) continue;
    // The steps grow with the length; go back to the smallest length.
    let best = filter;
    for (let shorter = length - 2; shorter >= 2; shorter -= 2) {
      const trial = design(shorter);
      if (trial.bandwidth < target) return best;
      best = trial;
    }
    return best;
  }
  throw new RangeError(`${fn}: the bandwidth ${target} needs more than 10000 taps`);
}

/** Largest `f` for which `|H - exp(-iπ d f)| <= ripple` on `[0, f]`. */
function delayBandwidth(h: readonly number[], d: number, ripple: number): number {
  const error = (f: number): number => {
    let [re, im] = [-Math.cos(Math.PI * d * f), Math.sin(Math.PI * d * f)];
    h.forEach((v, k) => {
      re += v * Math.cos(Math.PI * k * f);
      im -= v * Math.sin(Math.PI * k * f);
    });
    return Math.hypot(re, im);
  };
  const count = 8 * h.length;
  let i = 1;
  while (i <= count && error(i / count) <= ripple) i++;
  if (i > count) return 1;
  let [lo, hi] = [(i - 1) / count, i / count];
  while (hi - lo > 1e-12) {
    const mid = (lo + hi) / 2;
    if (error(mid) <= ripple) lo = mid;
    else hi = mid;
  }
  return lo;
}
