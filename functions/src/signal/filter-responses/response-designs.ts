/**
 * Filters from the description of their response: `designLowpassFIR`, `designHighpassFIR`,
 * `designBandpassFIR`, `designBandstopFIR`, `designLowpassIIR`, `designHighpassIIR`,
 * `designBandpassIIR`, `designBandstopIIR` and `designNotchPeakIIR`, with the names of the MATLAB
 * DSP System Toolbox, and `kaiserwin`.
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { firgr } from '../equiripple/firgr.js';
import type { FirWindowSpec } from '../filters/filter-design.js';
import {
  designfilt,
  type DesignfiltOptions,
  type DigitalFilter,
} from '../filters/filter-objects.js';
import { fir1, kaiserord } from '../filters/fir-design-extra.js';
import { firls } from '../filters/fir-smoothing.js';
import {
  checkOptions,
  integerInRange,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';

/** A frequency of a lowpass or highpass filter, or the two frequencies of a band filter. */
export type ResponseFrequency = number | readonly [number, number];

/** Options of the `design…FIR` functions. */
export interface FirResponseOptions {
  /** Filter order. Without it the smallest order that meets the ripples is found. */
  filterOrder?: number;
  /** Frequency with half the gain: selects the window method. */
  cutoffFrequency?: ResponseFrequency;
  /** End (or start) of the passband; for a band filter its two edges. */
  passbandFrequency?: ResponseFrequency;
  /** Start (or end) of the stopband; for a band filter its two edges. */
  stopbandFrequency?: ResponseFrequency;
  /** Peak-to-peak ripple of the passband in dB (default 1). */
  passbandRipple?: number;
  /** Attenuation of the stopband in dB (default 60). */
  stopbandAttenuation?: number;
  /**
   * `'window'` with `cutoffFrequency`; `'equiripple'` (default), `'kaiserwin'` (no `filterOrder`) or
   * `'ls'` (with `filterOrder`) with the two band edges.
   */
  designMethod?: 'window' | 'equiripple' | 'kaiserwin' | 'ls';
  /** Window of the window method (default `'hamming'`). */
  window?: FirWindowSpec;
  /** Sampling frequency (default 2, so that frequencies are fractions of the Nyquist frequency). */
  sampleRate?: number;
}

/** Options of the `design…IIR` functions. */
export interface IirResponseOptions {
  /** Filter order (even for a band filter). Without it the smallest order is found. */
  filterOrder?: number;
  /** Frequency with half the power, for a Butterworth filter of given order. */
  halfPowerFrequency?: ResponseFrequency;
  /** End (or start) of the passband; for a band filter its two edges. */
  passbandFrequency?: ResponseFrequency;
  /** Start (or end) of the stopband; for a band filter its two edges. */
  stopbandFrequency?: ResponseFrequency;
  /** Ripple of the passband in dB (default 1). */
  passbandRipple?: number;
  /** Attenuation of the stopband in dB (default 60). */
  stopbandAttenuation?: number;
  /** Default: `'butter'` for a given order, `'ellip'` for the smallest order. */
  designMethod?: 'butter' | 'cheby1' | 'cheby2' | 'ellip';
  /** Sampling frequency (default 2, so that frequencies are fractions of the Nyquist frequency). */
  sampleRate?: number;
}

type Response = 'lowpass' | 'highpass' | 'bandpass' | 'bandstop';

const isBand = (response: Response): boolean => response.startsWith('band');

/** Frequencies as increasing fractions of the Nyquist frequency. */
function readFrequency(
  fn: string,
  name: string,
  response: Response,
  value: ResponseFrequency | undefined,
  sampleRate: number
): number[] {
  if (value === undefined) throw new TypeError(`${fn}: ${name} is needed`);
  const list = typeof value === 'number' ? [value] : numberVector(fn, value);
  if (list.length !== (isBand(response) ? 2 : 1)) {
    const kind = isBand(response) ? 'a pair [f1, f2]' : 'one number';
    throw new TypeError(`${fn}: ${name} must be ${kind}`);
  }
  const w = list.map((f) => (2 * f) / sampleRate);
  if (!w.every((f, i) => f > (i === 0 ? 0 : w[i - 1]) && f < 1)) {
    throw new RangeError(`${fn}: ${name} must increase between 0 and ${sampleRate / 2}`);
  }
  return w;
}

/** Edges of the passbands and stopbands in the order of the frequencies, 0 and 1 excluded. */
function bandEdges(fn: string, response: Response, pass: number[], stop: number[]): number[] {
  const edges = {
    lowpass: [pass[0], stop[0]],
    highpass: [stop[0], pass[0]],
    bandpass: [stop[0], pass[0], pass[1], stop[1]],
    bandstop: [pass[0], stop[0], stop[1], pass[1]],
  }[response];
  if (!edges.every((f, i) => i === 0 || f > edges[i - 1])) {
    throw new RangeError(`${fn}: the passband and the stopband must not overlap`);
  }
  return edges;
}

const firKeys = [
  'filterOrder',
  'cutoffFrequency',
  'passbandFrequency',
  'stopbandFrequency',
  'passbandRipple',
  'stopbandAttenuation',
  'designMethod',
  'window',
  'sampleRate',
] as const;

/** Reject options that the chosen design does not use, so that none is ignored. */
function unused(fn: string, options: object, names: readonly string[], why: string): void {
  const given = names.find((name) => (options as Record<string, unknown>)[name] !== undefined);
  if (given !== undefined) throw new TypeError(`${fn}: ${given} does not apply to ${why}`);
}

function designFir(fn: string, response: Response, opts: FirResponseOptions): number[] {
  const o = checkOptions(fn, opts, firKeys);
  const rate = positiveNumber(fn, 'sampleRate', o.sampleRate ?? 2);
  const order =
    o.filterOrder === undefined
      ? undefined
      : integerInRange(fn, 'filterOrder', o.filterOrder, 1, 1000);
  const method = oneOf(
    fn,
    'designMethod',
    o.designMethod ?? (o.cutoffFrequency === undefined ? 'equiripple' : 'window'),
    ['window', 'equiripple', 'kaiserwin', 'ls']
  );
  const highEnd = response === 'highpass' || response === 'bandstop';
  if (order !== undefined && highEnd && order % 2 !== 0) {
    throw new RangeError(`${fn}: a filter that passes the Nyquist frequency needs an even order`);
  }
  if (method === 'window') {
    unused(
      fn,
      o,
      ['passbandFrequency', 'stopbandFrequency', 'passbandRipple', 'stopbandAttenuation'],
      'the window method'
    );
    const w = readFrequency(fn, 'cutoffFrequency', response, o.cutoffFrequency, rate);
    const type = (
      { lowpass: 'low', highpass: 'high', bandpass: 'bandpass', bandstop: 'stop' } as const
    )[response];
    return fir1(order ?? 50, w.length === 1 ? w[0] : w, type, o.window ?? 'hamming');
  }
  unused(fn, o, ['cutoffFrequency', 'window'], `the method '${method}'`);
  const edges = bandEdges(
    fn,
    response,
    readFrequency(fn, 'passbandFrequency', response, o.passbandFrequency, rate),
    readFrequency(fn, 'stopbandFrequency', response, o.stopbandFrequency, rate)
  );
  const amplitudes = {
    lowpass: [1, 0],
    highpass: [0, 1],
    bandpass: [0, 1, 0],
    bandstop: [1, 0, 1],
  }[response];
  const r = 10 ** (positiveNumber(fn, 'passbandRipple', o.passbandRipple ?? 1) / 20);
  const s = 10 ** (-positiveNumber(fn, 'stopbandAttenuation', o.stopbandAttenuation ?? 60) / 20);
  const ripples = amplitudes.map((a) => (a === 1 ? (r - 1) / (r + 1) : s));
  if (method === 'kaiserwin') {
    unused(fn, o, ['filterOrder'], "the method 'kaiserwin'");
    return kaiserwin(edges, amplitudes, ripples);
  }
  const f = [0, ...edges, 1];
  const a = amplitudes.flatMap((v) => [v, v]);
  if (order === undefined) {
    if (method === 'ls') throw new TypeError(`${fn}: the method 'ls' needs filterOrder`);
    return firgr('minorder', f, a, ripples).h;
  }
  if (method === 'equiripple') {
    return firgr(
      order,
      f,
      a,
      ripples.map((d) => s / d)
    ).h;
  }
  if (order % 2 !== 0) throw new RangeError(`${fn}: the method 'ls' needs an even order`);
  return firls(
    order + 1,
    f,
    a,
    ripples.map((d) => (s / d) ** 2)
  );
}

/**
 * Lowpass FIR filter, matching MATLAB `designLowpassFIR(Name = Value)`.
 *
 * With `cutoffFrequency` the window method makes a filter of the order `filterOrder` (default 50).
 * With `passbandFrequency` and `stopbandFrequency` the filter is equiripple; without `filterOrder` it
 * has the smallest order that meets `passbandRipple` and `stopbandAttenuation`. An option that the
 * design does not use throws.
 *
 * @param opts - {@link FirResponseOptions}
 * @returns Filter coefficients
 * @example
 * designLowpassFIR({ filterOrder: 30, cutoffFrequency: 0.4, window: 'hann' });
 * designLowpassFIR({ passbandFrequency: 0.4, stopbandFrequency: 0.5, stopbandAttenuation: 80 });
 */
export function designLowpassFIR(opts: FirResponseOptions): number[] {
  return designFir('designLowpassFIR', 'lowpass', opts);
}

/**
 * Highpass FIR filter, matching MATLAB `designHighpassFIR(Name = Value)`.
 *
 * @param opts - {@link FirResponseOptions}, as for {@link designLowpassFIR}; `filterOrder` must be
 *   even
 */
export function designHighpassFIR(opts: FirResponseOptions): number[] {
  return designFir('designHighpassFIR', 'highpass', opts);
}

/**
 * Bandpass FIR filter, matching MATLAB `designBandpassFIR(Name = Value)`.
 *
 * @param opts - {@link FirResponseOptions}, as for {@link designLowpassFIR}, with pairs of
 *   frequencies
 * @example
 * designBandpassFIR({ cutoffFrequency: [100, 200], sampleRate: 1000 });
 */
export function designBandpassFIR(opts: FirResponseOptions): number[] {
  return designFir('designBandpassFIR', 'bandpass', opts);
}

/**
 * Bandstop FIR filter, matching MATLAB `designBandstopFIR(Name = Value)`.
 *
 * @param opts - {@link FirResponseOptions}, as for {@link designLowpassFIR}, with pairs of
 *   frequencies; `filterOrder` must be even
 */
export function designBandstopFIR(opts: FirResponseOptions): number[] {
  return designFir('designBandstopFIR', 'bandstop', opts);
}

/**
 * FIR filter by the Kaiser window method with the order and the window of the specification, the
 * design method `'kaiserwin'` of MATLAB. {@link kaiserord} estimates them; the order is then raised
 * until the filter meets the ripples.
 *
 * @param f - Band edges in increasing order without 0 and 1, as fractions of the Nyquist frequency
 * @param a - Gain of each band, 0 or 1 in turn; one more entry than half the number of edges
 * @param dev - Largest ripple of each band
 * @returns Filter coefficients
 * @example
 * kaiserwin([0.4, 0.5], [1, 0], [0.01, 0.001]);
 */
export function kaiserwin(f: SignalInput, a: SignalInput, dev: SignalInput): number[] {
  const fn = 'kaiserwin';
  const [edges, gains, ripples] = [f, a, dev].map((v) => numberVector(fn, v));
  const estimate = kaiserord(edges, gains, ripples);
  const step =
    estimate.ftype === 'high' || estimate.ftype === 'stop' || estimate.ftype === 'DC-1' ? 2 : 1;
  let h: number[] = [];
  for (let extra = 0; extra <= 40; extra++) {
    const w = estimate.Wn;
    h = fir1(estimate.n + extra * step, w.length === 1 ? w[0] : w, estimate.ftype, [
      'kaiser',
      estimate.beta,
    ]);
    if (meets(h, [0, ...edges, 1], gains, ripples)) return h;
  }
  return h;
}

function meets(
  h: readonly number[],
  edges: readonly number[],
  gains: readonly number[],
  ripples: readonly number[]
): boolean {
  const c = (h.length - 1) / 2;
  const amplitude = (f: number): number =>
    h.reduce((s, v, k) => s + v * Math.cos(Math.PI * (k - c) * f), 0);
  return gains.every((gain, i) => {
    const [lo, hi] = [edges[2 * i], edges[2 * i + 1]];
    const count = Math.max(8, Math.ceil(8 * h.length * (hi - lo)));
    for (let k = 0; k <= count; k++) {
      if (Math.abs(amplitude(lo + ((hi - lo) * k) / count) - gain) > ripples[i]) return false;
    }
    return true;
  });
}

const iirKeys = [
  'filterOrder',
  'halfPowerFrequency',
  'passbandFrequency',
  'stopbandFrequency',
  'passbandRipple',
  'stopbandAttenuation',
  'designMethod',
  'sampleRate',
] as const;

function designIir(fn: string, response: Response, opts: IirResponseOptions): DigitalFilter {
  const o = checkOptions(fn, opts, iirKeys);
  const rate = positiveNumber(fn, 'sampleRate', o.sampleRate ?? 2);
  const method = oneOf(
    fn,
    'designMethod',
    o.designMethod ?? (o.filterOrder === undefined ? 'ellip' : 'butter'),
    ['butter', 'cheby1', 'cheby2', 'ellip']
  );
  const [rp, rs] = [o.passbandRipple ?? 1, o.stopbandAttenuation ?? 60];
  positiveNumber(fn, 'passbandRipple', rp);
  positiveNumber(fn, 'stopbandAttenuation', rs);
  const spec: DesignfiltOptions = {
    designMethod: method,
    passbandRipple: rp,
    stopbandAttenuation: rs,
  };
  if (o.sampleRate !== undefined) spec.sampleRate = rate;
  const set = (
    name: 'halfPowerFrequency' | 'passbandFrequency' | 'stopbandFrequency'
  ): number[] => {
    const w = readFrequency(fn, name, response, o[name], rate);
    const hertz = w.map((v) => (v * rate) / 2);
    if (hertz.length === 1) spec[name] = hertz[0];
    else [spec[`${name}1`], spec[`${name}2`]] = hertz;
    return w;
  };
  if (o.filterOrder === undefined) {
    unused(fn, o, ['halfPowerFrequency'], 'a filter of the smallest order');
    bandEdges(fn, response, set('passbandFrequency'), set('stopbandFrequency'));
  } else {
    spec.filterOrder = integerInRange(fn, 'filterOrder', o.filterOrder, 1, 500);
    if (isBand(response) && spec.filterOrder % 2 !== 0) {
      throw new RangeError(`${fn}: the order of a band filter must be even`);
    }
    const used = {
      butter: 'halfPowerFrequency',
      cheby1: 'passbandFrequency',
      cheby2: 'stopbandFrequency',
      ellip: 'passbandFrequency',
    } as const;
    const names = ['halfPowerFrequency', 'passbandFrequency', 'stopbandFrequency'];
    const other = names.filter((name) => name !== used[method]);
    if (method === 'butter' || method === 'cheby2') other.push('passbandRipple');
    if (method === 'butter' || method === 'cheby1') other.push('stopbandAttenuation');
    unused(fn, o, other, `the method '${method}' with a given order`);
    set(used[method]);
  }
  return designfilt(`${response}iir`, spec);
}

/**
 * Lowpass IIR filter, matching MATLAB `designLowpassIIR(Name = Value)`.
 *
 * With `filterOrder`, each method takes its own frequency: `'butter'` `halfPowerFrequency`,
 * `'cheby1'` and `'ellip'` `passbandFrequency`, `'cheby2'` `stopbandFrequency`. Without it, the
 * filter has the smallest order that meets `passbandRipple` at `passbandFrequency` and
 * `stopbandAttenuation` at `stopbandFrequency`. An option that the design does not use throws.
 *
 * @param opts - {@link IirResponseOptions}
 * @example
 * designLowpassIIR({ filterOrder: 6, halfPowerFrequency: 0.3 });
 * designLowpassIIR({ passbandFrequency: 0.3, stopbandFrequency: 0.4, designMethod: 'cheby2' });
 */
export function designLowpassIIR(opts: IirResponseOptions): DigitalFilter {
  return designIir('designLowpassIIR', 'lowpass', opts);
}

/**
 * Highpass IIR filter, matching MATLAB `designHighpassIIR(Name = Value)`.
 *
 * @param opts - {@link IirResponseOptions}, as for {@link designLowpassIIR}
 */
export function designHighpassIIR(opts: IirResponseOptions): DigitalFilter {
  return designIir('designHighpassIIR', 'highpass', opts);
}

/**
 * Bandpass IIR filter, matching MATLAB `designBandpassIIR(Name = Value)`.
 *
 * @param opts - {@link IirResponseOptions}, as for {@link designLowpassIIR}, with pairs of
 *   frequencies and an even order
 */
export function designBandpassIIR(opts: IirResponseOptions): DigitalFilter {
  return designIir('designBandpassIIR', 'bandpass', opts);
}

/**
 * Bandstop IIR filter, matching MATLAB `designBandstopIIR(Name = Value)`.
 *
 * @param opts - {@link IirResponseOptions}, as for {@link designLowpassIIR}, with pairs of
 *   frequencies and an even order
 */
export function designBandstopIIR(opts: IirResponseOptions): DigitalFilter {
  return designIir('designBandstopIIR', 'bandstop', opts);
}

/** Options for {@link designNotchPeakIIR}. */
export interface NotchPeakOptions {
  /** `'notch'` (default) or `'peak'`. */
  response?: 'notch' | 'peak';
  /** Frequency of the notch or the peak. */
  centerFrequency: number;
  /** Width of the band; give it or `qualityFactor`. */
  bandwidth?: number;
  /** Center frequency divided by the bandwidth. */
  qualityFactor?: number;
  /** Filter order, even (default 2). */
  filterOrder?: number;
  /** Ripple of the passband in dB: makes a Chebyshev type I or an elliptic filter. */
  passbandRipple?: number;
  /** Attenuation of the stopband in dB: makes a Chebyshev type II or an elliptic filter. */
  stopbandAttenuation?: number;
  /** Sampling frequency (default 2). */
  sampleRate?: number;
}

/**
 * Notch or peak filter of any even order, matching MATLAB `designNotchPeakIIR(Name = Value)`.
 *
 * The bandwidth is that at -3 dB for the Butterworth design. With a ripple it is that of the band
 * edge that the ripple or the attenuation refers to. A filter of order 2 is that of {@link iirNotch}
 * or {@link iirPeak}.
 *
 * @param opts - {@link NotchPeakOptions}
 */
export function designNotchPeakIIR(opts: NotchPeakOptions): DigitalFilter {
  const fn = 'designNotchPeakIIR';
  const o = checkOptions(fn, opts, [
    'response',
    'centerFrequency',
    'bandwidth',
    'qualityFactor',
    'filterOrder',
    'passbandRipple',
    'stopbandAttenuation',
    'sampleRate',
  ]);
  const response = oneOf(fn, 'response', o.response ?? 'notch', ['notch', 'peak']);
  const rate = positiveNumber(fn, 'sampleRate', o.sampleRate ?? 2);
  const centre = positiveNumber(fn, 'centerFrequency', o.centerFrequency);
  if ((o.bandwidth === undefined) === (o.qualityFactor === undefined)) {
    throw new TypeError(`${fn}: give either bandwidth or qualityFactor`);
  }
  const width =
    o.bandwidth === undefined
      ? centre / positiveNumber(fn, 'qualityFactor', o.qualityFactor)
      : positiveNumber(fn, 'bandwidth', o.bandwidth);
  if (!(centre < rate / 2) || !(width < rate / 2)) {
    throw new RangeError(`${fn}: the frequencies must be below ${rate / 2}`);
  }
  const order = integerInRange(fn, 'filterOrder', o.filterOrder ?? 2, 2, 500);
  if (order % 2 !== 0) throw new RangeError(`${fn}: filterOrder must be even`);
  // Band edges w1 < w0 < w2 with w2 - w1 = width and tan(w1/2) tan(w2/2) = tan²(w0/2)
  const w0 = Math.tan((Math.PI * centre) / rate);
  const half = ((1 + w0 * w0) * Math.tan((Math.PI * width) / rate)) / 2;
  const upper = half + Math.hypot(half, w0);
  const edges = [(w0 * w0) / upper, upper].map((t) => (Math.atan(t) * rate) / Math.PI);
  const [rp, rs] = [o.passbandRipple, o.stopbandAttenuation];
  let method: 'butter' | 'cheby1' | 'cheby2' | 'ellip' = 'butter';
  if (rp !== undefined) method = rs === undefined ? 'cheby1' : 'ellip';
  else if (rs !== undefined) method = 'cheby2';
  const band = [edges[0], edges[1]] as const;
  const design = response === 'notch' ? designBandstopIIR : designBandpassIIR;
  return design({
    filterOrder: order,
    designMethod: method,
    ...(method === 'butter'
      ? { halfPowerFrequency: band }
      : method === 'cheby2'
        ? { stopbandFrequency: band }
        : { passbandFrequency: band }),
    ...(rp === undefined ? {} : { passbandRipple: rp }),
    ...(rs === undefined ? {} : { stopbandAttenuation: rs }),
    ...(o.sampleRate === undefined ? {} : { sampleRate: rate }),
  });
}
