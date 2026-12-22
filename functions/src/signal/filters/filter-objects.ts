/**
 * MATLAB-style filter descriptor (`digitalFilter`), declarative filter designer
 * (`designfilt`), filter order inspection (`filtord`), and high-quality zero-phase
 * one-call signal filters (`lowpass`, `highpass`, `bandpass`, `bandstop`).
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { butter, firwin, lfilter, type Vec } from './filter-design.js';
import {
  buttord,
  cheb1ord,
  cheb2ord,
  cheby1,
  cheby2,
  ellip,
  ellipord,
  sosfilt,
} from './iir-design.js';
import { iirdesign } from './iir-advanced.js';
import { fir1, firpm, firpmord, kaiserord } from './fir-design-extra.js';
import { firls } from './fir-smoothing.js';
import { filtfilt, sosfiltfilt, type PadlenOptions } from '../signal-filter-extra.js';
import {
  freqz_sos,
  impz,
  isallpass,
  isfir,
  islinphase,
  ismaxphase,
  isminphase,
  isstable,
  stepz,
  type DigitalResponseOptions,
  type SystemFreqResponse,
  type TimeResponseResult,
} from '../systems/system-analysis.js';
import { sos2tf } from '../systems/system-response.js';
import { type FilterBtype } from './filter-transforms.js';
import { Complex } from '@danielsimonjr/mathts-core';

/** Digital filter response type accepted by {@link designfilt}. */
export type DesignfiltResponse =
  | 'lowpassiir'
  | 'highpassiir'
  | 'bandpassiir'
  | 'bandstopiir'
  | 'lowpassfir'
  | 'highpassfir'
  | 'bandpassfir'
  | 'bandstopfir';

/** Design method accepted by {@link designfilt}. */
export type DesignfiltMethod =
  'butter' | 'cheby1' | 'cheby2' | 'ellip' | 'equiripple' | 'kaiserwin' | 'ls' | 'window';

/** Specification object for constructing a {@link DigitalFilter} via {@link digitalFilter}. */
export interface DigitalFilterSpec {
  /** Numerator coefficients (FIR taps or IIR numerator). */
  b?: readonly number[];
  /** Alias for `b` (MATLAB `Coefficients` property for FIR filters). */
  coefficients?: readonly number[];
  /** Denominator coefficients (default `[1]`). */
  a?: readonly number[];
  /** Optional second-order sections matrix (`nSections x 6`) for IIR filters. */
  sos?: readonly (readonly number[])[];
  /** Optional scalar overall gain for SOS representation (default `1`). */
  gain?: number;
  /** Sampling rate in Hz (optional; `undefined` means normalized Nyquist = 1). */
  sampleRate?: number;
  /** Descriptive response type (e.g. `'lowpassiir'`). */
  responseType?: string;
  /** Descriptive design method (e.g. `'butter'`, `'equiripple'`). */
  designMethod?: string;
}

/**
 * Digital filter object encapsulating FIR, IIR `(b, a)`, or cascaded SOS
 * coefficients and analysis/filtering methods, matching MATLAB's `digitalFilter`.
 */
export class DigitalFilter {
  /** Numerator polynomial coefficients (or FIR taps). */
  readonly b: number[];
  /** Denominator polynomial coefficients (`[1]` for FIR). */
  readonly a: number[];
  /** Second-order sections matrix if represented in SOS form (`undefined` for FIR). */
  readonly sos?: number[][];
  /** Sampling rate in Hz, or `undefined` when normalized to Nyquist (`fs = 2`). */
  readonly sampleRate?: number;
  /** Filter response type label. */
  readonly responseType: string;
  /** Design method label. */
  readonly designMethod: string;

  constructor(spec: DigitalFilterSpec) {
    this.sampleRate = spec.sampleRate;
    this.responseType = spec.responseType ?? 'custom';
    this.designMethod = spec.designMethod ?? 'direct';

    if (spec.sos !== undefined) {
      const g = spec.gain ?? 1;
      const sosCopy = spec.sos.map((row, idx) => {
        if (row.length !== 6) {
          throw new RangeError('digitalFilter: each SOS row must have 6 entries');
        }
        return idx === 0 && g !== 1
          ? [row[0] * g, row[1] * g, row[2] * g, row[3], row[4], row[5]]
          : row.slice();
      });
      this.sos = sosCopy;
      const tf = sos2tf(sosCopy);
      this.b = tf.b;
      this.a = tf.a;
    } else {
      const rawB = spec.b ?? spec.coefficients;
      if (rawB === undefined) {
        throw new TypeError('digitalFilter: provide b, coefficients, or sos');
      }
      this.b = numberVector('digitalFilter', rawB);
      this.a = spec.a === undefined ? [1] : numberVector('digitalFilter', spec.a);
      if (this.a.length === 0 || this.a[0] === 0) {
        throw new RangeError('digitalFilter: denominator a must be non-empty with a[0] !== 0');
      }
    }
  }

  /** Alias for numerator coefficients `b` (matches MATLAB `d.Coefficients`). */
  get coefficients(): number[] {
    return this.b.slice();
  }

  /** Effective filter order (matches MATLAB `filtord(d)`). */
  get filterOrder(): number {
    return this.sos !== undefined ? filtord(this.sos) : filtord(this.b, this.a);
  }

  /** Whether this filter is FIR. */
  isfir(): boolean {
    return this.sos === undefined && isfir(this.b, this.a);
  }

  /** Whether this filter is BIBO stable. */
  isstable(): boolean {
    return isstable(this.b, this.a);
  }

  /** Whether this filter has linear phase. */
  islinphase(tol?: number): boolean {
    return islinphase(this.b, this.a, tol);
  }

  /** Whether this filter is minimum phase. */
  isminphase(tol?: number): boolean {
    return isminphase(this.b, this.a, tol);
  }

  /** Whether this filter is maximum phase. */
  ismaxphase(tol?: number): boolean {
    return ismaxphase(this.b, this.a, tol);
  }

  /** Whether this filter is all-pass. */
  isallpass(tol?: number): boolean {
    return isallpass(this.b, this.a, tol);
  }

  /** Apply causal filtering to `x`. */
  filter(x: Vec): number[] {
    return this.sos !== undefined ? sosfilt(this.sos, x) : lfilter(this.b, this.a, x);
  }

  /** Apply zero-phase forward-backward filtering to `x`. */
  filtfilt(x: Vec, opts?: PadlenOptions): number[] {
    return this.sos !== undefined
      ? sosfiltfilt(this.sos, x, opts)
      : filtfilt(this.b, this.a, x, opts);
  }

  /** Evaluate the complex frequency response `{ w, h }`. */
  freqz(worN: number | Vec = 512, opts?: DigitalResponseOptions): SystemFreqResponse {
    const merged: DigitalResponseOptions = {
      fs: this.sampleRate,
      ...opts,
    };
    if (this.sos !== undefined) {
      return freqz_sos(this.sos, worN, merged);
    }
    const whole = merged.whole === true || merged.whole === 'whole';
    const last = whole ? 2 * Math.PI : Math.PI;
    const fs = merged.fs;
    let omega: number[];
    let wOut: number[];
    if (typeof worN === 'number') {
      const denom = merged.includeNyquist && worN > 1 ? worN - 1 : worN;
      omega = Array.from({ length: worN }, (_, i) => (i / denom) * last);
      wOut = fs === undefined ? omega : omega.map((v) => (v * fs) / (2 * Math.PI));
    } else {
      wOut = numberVector('freqz', worN);
      omega = fs === undefined ? wOut : wOut.map((f) => (2 * Math.PI * f) / fs);
    }
    const h = omega.map((w) => {
      let nr = 0;
      let ni = 0;
      for (let k = 0; k < this.b.length; k++) {
        nr += this.b[k] * Math.cos(-k * w);
        ni += this.b[k] * Math.sin(-k * w);
      }
      let dr = 0;
      let di = 0;
      for (let k = 0; k < this.a.length; k++) {
        dr += this.a[k] * Math.cos(-k * w);
        di += this.a[k] * Math.sin(-k * w);
      }
      return new Complex(nr, ni).divide(new Complex(dr, di));
    });
    return { w: wOut, h };
  }

  /** Compute the impulse response `{ h, t }`. */
  impz(n?: number): TimeResponseResult {
    return impz(this.b, this.a, n, this.sampleRate);
  }

  /** Compute the step response `{ h, t }`. */
  stepz(n?: number): TimeResponseResult {
    return stepz(this.b, this.a, n, this.sampleRate);
  }
}

/**
 * Construct a {@link DigitalFilter} object from FIR, IIR `(b, a)`, or SOS
 * specifications, matching MATLAB `digitalFilter`.
 */
export function digitalFilter(spec: DigitalFilterSpec): DigitalFilter {
  if (typeof spec !== 'object' || spec === null) {
    throw new TypeError(`digitalFilter: expected a specification object (got ${typeof spec})`);
  }
  return new DigitalFilter(spec);
}

/**
 * Return the filter order of a transfer function `(b, a)`, SOS matrix, or
 * {@link DigitalFilter}, matching MATLAB `filtord`.
 *
 * @param bOrSosOrFilter - Numerator `b`, `nSections x 6` SOS matrix, or `DigitalFilter`
 * @param a - Optional denominator `a` (for TF form)
 * @returns Non-negative integer filter order
 */
export function filtord(
  bOrSosOrFilter: DigitalFilter | Vec | NativeMatrixInput<readonly (readonly number[])[]>,
  a?: Vec
): number {
  if (bOrSosOrFilter instanceof DigitalFilter) {
    return bOrSosOrFilter.filterOrder;
  }
  // SOS matrix form: array of 6-element rows.
  if (
    a === undefined &&
    Array.isArray(bOrSosOrFilter) &&
    bOrSosOrFilter.length > 0 &&
    Array.isArray(bOrSosOrFilter[0])
  ) {
    const sos = nativeMatrixRows(bOrSosOrFilter as readonly (readonly number[])[]);
    let order = 0;
    for (const sec of sos) {
      if (sec.length !== 6) {
        throw new RangeError('filtord: each SOS section must have 6 entries');
      }
      if (sec[2] !== 0 || sec[5] !== 0) order += 2;
      else if (sec[1] !== 0 || sec[4] !== 0) order += 1;
    }
    return order;
  }

  const bv = numberVector('filtord', bOrSosOrFilter as Vec);
  const av = a === undefined ? [1] : numberVector('filtord', a);
  let nb = bv.length - 1;
  while (nb > 0 && bv[nb] === 0) nb--;
  let na = av.length - 1;
  while (na > 0 && av[na] === 0) na--;
  return Math.max(nb, na, 0);
}

// ---------------------------------------------------------------------------
// `designfilt` (MATLAB declarative filter designer)
// ---------------------------------------------------------------------------

/** Options accepted by {@link designfilt} (both camelCase and MATLAB PascalCase aliases). */
export interface DesignfiltOptions {
  filterOrder?: number;
  FilterOrder?: number;
  halfPowerFrequency?: number;
  HalfPowerFrequency?: number;
  halfPowerFrequency1?: number;
  HalfPowerFrequency1?: number;
  halfPowerFrequency2?: number;
  HalfPowerFrequency2?: number;
  cutoffFrequency?: number;
  CutoffFrequency?: number;
  cutoffFrequency1?: number;
  CutoffFrequency1?: number;
  cutoffFrequency2?: number;
  CutoffFrequency2?: number;
  passbandFrequency?: number;
  PassbandFrequency?: number;
  passbandFrequency1?: number;
  PassbandFrequency1?: number;
  passbandFrequency2?: number;
  PassbandFrequency2?: number;
  stopbandFrequency?: number;
  StopbandFrequency?: number;
  stopbandFrequency1?: number;
  StopbandFrequency1?: number;
  stopbandFrequency2?: number;
  StopbandFrequency2?: number;
  passbandRipple?: number;
  PassbandRipple?: number;
  stopbandAttenuation?: number;
  StopbandAttenuation?: number;
  designMethod?: DesignfiltMethod;
  DesignMethod?: DesignfiltMethod;
  sampleRate?: number;
  SampleRate?: number;
  window?: string;
  Window?: string;
}

/**
 * Design a {@link DigitalFilter} from a declarative response type and specification
 * object, matching MATLAB `designfilt(responseType, opts)`.
 *
 * Supports fixed-order and minimum-order IIR (`butter`, `cheby1`, `cheby2`, `ellip`)
 * and FIR (`equiripple`, `kaiserwin`, `ls`, `window`) designs across lowpass,
 * highpass, bandpass, and bandstop responses.
 *
 * @param response - Response type (e.g. `'lowpassiir'`, `'bandpassfir'`)
 * @param opts - Design parameters (camelCase or MATLAB PascalCase property names)
 * @returns Configured {@link DigitalFilter} instance
 */
export function designfilt(response: DesignfiltResponse, opts: DesignfiltOptions): DigitalFilter {
  if (typeof response !== 'string') {
    throw new TypeError(`designfilt: response must be a string (got ${typeof response})`);
  }
  if (typeof opts !== 'object' || opts === null) {
    throw new TypeError('designfilt: options object is required');
  }
  const resp = response.toLowerCase() as DesignfiltResponse;
  const isIir = resp.endsWith('iir');
  const isFir = resp.endsWith('fir');
  if (!isIir && !isFir) {
    throw new TypeError(`designfilt: unknown response type ${JSON.stringify(response)}`);
  }
  const bandKey = resp.slice(0, -3);
  const btypeMap: Record<string, FilterBtype> = {
    lowpass: 'low',
    highpass: 'high',
    bandpass: 'bandpass',
    bandstop: 'bandstop',
  };
  const btype = btypeMap[bandKey];
  if (btype === undefined) {
    throw new TypeError(`designfilt: unknown response type ${JSON.stringify(response)}`);
  }

  const order = opts.filterOrder ?? opts.FilterOrder;
  const fs = opts.sampleRate ?? opts.SampleRate;
  const nyq = fs !== undefined ? fs / 2 : 1;
  const normF = (v: number | undefined): number | undefined =>
    v === undefined ? undefined : v / nyq;

  const fc = normF(
    opts.halfPowerFrequency ??
      opts.HalfPowerFrequency ??
      opts.cutoffFrequency ??
      opts.CutoffFrequency
  );
  const fc1 = normF(
    opts.halfPowerFrequency1 ??
      opts.HalfPowerFrequency1 ??
      opts.cutoffFrequency1 ??
      opts.CutoffFrequency1
  );
  const fc2 = normF(
    opts.halfPowerFrequency2 ??
      opts.HalfPowerFrequency2 ??
      opts.cutoffFrequency2 ??
      opts.CutoffFrequency2
  );
  const fp = normF(opts.passbandFrequency ?? opts.PassbandFrequency);
  const fp1 = normF(opts.passbandFrequency1 ?? opts.PassbandFrequency1);
  const fp2 = normF(opts.passbandFrequency2 ?? opts.PassbandFrequency2);
  const fstop = normF(opts.stopbandFrequency ?? opts.StopbandFrequency);
  const fstop1 = normF(opts.stopbandFrequency1 ?? opts.StopbandFrequency1);
  const fstop2 = normF(opts.stopbandFrequency2 ?? opts.StopbandFrequency2);
  const rp = opts.passbandRipple ?? opts.PassbandRipple ?? 1;
  const rs = opts.stopbandAttenuation ?? opts.StopbandAttenuation ?? 60;
  const method = opts.designMethod ?? opts.DesignMethod;
  const win = opts.window ?? opts.Window ?? 'hamming';
  const isBand = btype === 'bandpass' || btype === 'bandstop';

  if (isIir) {
    const iirMethod = method ?? (order !== undefined ? 'butter' : 'ellip');
    // Fixed-order IIR
    if (order !== undefined) {
      // For bandpass/bandstop in MATLAB designfilt, FilterOrder is the total order (even),
      // while butter/cheby1/cheby2/ellip take half-order N.
      const protoOrder = isBand ? Math.max(1, Math.round(order / 2)) : order;
      const wn: number | [number, number] = isBand
        ? [fc1 ?? fp1 ?? fstop1 ?? 0.2, fc2 ?? fp2 ?? fstop2 ?? 0.6]
        : (fc ?? fp ?? fstop ?? 0.5);

      let sos: number[][];
      switch (iirMethod) {
        case 'butter':
          sos = butter(protoOrder, wn, btype, { output: 'sos' });
          break;
        case 'cheby1':
          sos = cheby1(protoOrder, rp, wn, btype, { output: 'sos' });
          break;
        case 'cheby2':
          sos = cheby2(protoOrder, rs, wn, btype, { output: 'sos' });
          break;
        case 'ellip':
          sos = ellip(protoOrder, rp, rs, wn, btype, { output: 'sos' });
          break;
        default:
          throw new TypeError(
            `designfilt: unsupported IIR designMethod ${JSON.stringify(iirMethod)}`
          );
      }
      return new DigitalFilter({
        sos,
        sampleRate: fs,
        responseType: resp,
        designMethod: iirMethod,
      });
    }

    // Minimum-order IIR from passband/stopband frequencies
    const wpSpec: number | [number, number] = isBand ? [fp1 ?? 0.25, fp2 ?? 0.55] : (fp ?? 0.3);
    const wsSpec: number | [number, number] = isBand
      ? [
          fstop1 ?? (btype === 'bandpass' ? 0.15 : 0.35),
          fstop2 ?? (btype === 'bandpass' ? 0.65 : 0.45),
        ]
      : (fstop ?? (btype === 'low' ? 0.45 : 0.2));

    const family =
      iirMethod === 'butter' ||
      iirMethod === 'cheby1' ||
      iirMethod === 'cheby2' ||
      iirMethod === 'ellip'
        ? iirMethod
        : 'ellip';
    let ordRes: { N: number; Wn: number | [number, number] };
    if (family === 'butter') {
      ordRes = isBand
        ? buttord(wpSpec as [number, number], wsSpec as [number, number], rp, rs)
        : buttord(wpSpec as number, wsSpec as number, rp, rs);
    } else if (family === 'cheby1') {
      ordRes = isBand
        ? cheb1ord(wpSpec as [number, number], wsSpec as [number, number], rp, rs)
        : cheb1ord(wpSpec as number, wsSpec as number, rp, rs);
    } else if (family === 'cheby2') {
      ordRes = isBand
        ? cheb2ord(wpSpec as [number, number], wsSpec as [number, number], rp, rs)
        : cheb2ord(wpSpec as number, wsSpec as number, rp, rs);
    } else {
      ordRes = isBand
        ? ellipord(wpSpec as [number, number], wsSpec as [number, number], rp, rs)
        : ellipord(wpSpec as number, wsSpec as number, rp, rs);
    }
    const sos =
      family === 'butter'
        ? butter(ordRes.N, ordRes.Wn, btype, { output: 'sos' })
        : family === 'cheby1'
          ? cheby1(ordRes.N, rp, ordRes.Wn, btype, { output: 'sos' })
          : family === 'cheby2'
            ? cheby2(ordRes.N, rs, ordRes.Wn, btype, { output: 'sos' })
            : ellip(ordRes.N, rp, rs, ordRes.Wn, btype, { output: 'sos' });
    return new DigitalFilter({ sos, sampleRate: fs, responseType: resp, designMethod: family });
  }

  // FIR designs
  const firMethod = method ?? (order !== undefined ? 'window' : 'equiripple');
  const devP = (Math.pow(10, rp / 20) - 1) / (Math.pow(10, rp / 20) + 1);
  const devS = Math.pow(10, -rs / 20);

  // Fixed-order windowed FIR
  if (order !== undefined && firMethod === 'window') {
    const wn = isBand ? [fc1 ?? fp1 ?? 0.25, fc2 ?? fp2 ?? 0.6] : (fc ?? fp ?? 0.4);
    const fir1Type = btype === 'bandstop' ? 'stop' : btype;
    const b = fir1(order, wn, fir1Type, win);
    return new DigitalFilter({
      b,
      a: [1],
      sampleRate: fs,
      responseType: resp,
      designMethod: firMethod,
    });
  }

  // Band edges & target amplitudes for equiripple / ls / kaiserwin
  let edges: number[];
  let amps: number[];
  let devs: number[];
  if (btype === 'low') {
    const p = fp ?? (fc !== undefined ? Math.max(0.01, fc - 0.05) : 0.3);
    const s = fstop ?? (fc !== undefined ? Math.min(0.99, fc + 0.05) : 0.45);
    edges = [p, s];
    amps = [1, 0];
    devs = [devP, devS];
  } else if (btype === 'high') {
    const s = fstop ?? (fc !== undefined ? Math.max(0.01, fc - 0.05) : 0.2);
    const p = fp ?? (fc !== undefined ? Math.min(0.99, fc + 0.05) : 0.35);
    edges = [s, p];
    amps = [0, 1];
    devs = [devS, devP];
  } else if (btype === 'bandpass') {
    const s1 = fstop1 ?? 0.15;
    const p1 = fp1 ?? fc1 ?? 0.25;
    const p2 = fp2 ?? fc2 ?? 0.55;
    const s2 = fstop2 ?? 0.65;
    edges = [s1, p1, p2, s2];
    amps = [0, 1, 0];
    devs = [devS, devP, devS];
  } else {
    const p1 = fp1 ?? fc1 ?? 0.15;
    const s1 = fstop1 ?? 0.25;
    const s2 = fstop2 ?? 0.55;
    const p2 = fp2 ?? fc2 ?? 0.65;
    edges = [p1, s1, s2, p2];
    amps = [1, 0, 1];
    devs = [devP, devS, devP];
  }

  let b: number[];
  if (firMethod === 'kaiserwin') {
    const k = kaiserord(edges, amps, devs);
    const nEff = order ?? k.n;
    b = fir1(nEff, k.Wn.length === 1 ? k.Wn[0] : k.Wn, k.ftype, ['kaiser', k.beta]);
  } else if (firMethod === 'ls') {
    const est = firpmord(edges, amps, devs);
    const nEff = order ?? est.n;
    const numtaps = nEff + 1 + (amps[amps.length - 1] !== 0 && nEff % 2 === 1 ? 1 : 0);
    b = firls(numtaps, est.fo, est.ao, est.w);
  } else {
    // 'equiripple' (default for minimum-order FIR)
    const est = firpmord(edges, amps, devs);
    const nEff = order ?? est.n;
    const finalN = amps[amps.length - 1] !== 0 && nEff % 2 === 1 ? nEff + 1 : nEff;
    b = firpm(finalN, est.fo, est.ao, est.w);
  }
  return new DigitalFilter({
    b,
    a: [1],
    sampleRate: fs,
    responseType: resp,
    designMethod: firMethod,
  });
}

// ---------------------------------------------------------------------------
// MATLAB-style one-call zero-phase filters: `lowpass`, `highpass`, `bandpass`, `bandstop`
// ---------------------------------------------------------------------------

/** Options for {@link lowpass}, {@link highpass}, {@link bandpass}, and {@link bandstop}. */
export interface BandFilterOptions {
  /** Impulse response type: `'auto'` (default), `'fir'`, or `'iir'`. */
  impulseResponse?: 'auto' | 'fir' | 'iir';
  /** Transition steepness in `[0.5, 1)` (default `0.85`). Higher = sharper transition. */
  steepness?: number;
  /** Minimum stopband attenuation in dB (default `60`). */
  stopbandAttenuation?: number;
  /** When `true`, return `{ y, filter }` instead of just `y` (default `false`). */
  returnFilter?: boolean;
}

/** Result of one-call band filters when `{ returnFilter: true }`. */
export interface BandFilterWithDesignResult {
  /** Zero-phase filtered signal. */
  y: number[];
  /** Designed {@link DigitalFilter}. */
  filter: DigitalFilter;
}

/** Apply symmetric FIR taps `h` (odd length `2M+1`) with zero phase via odd-reflection padding. */
function applyZeroPhaseFir(x: number[], h: number[]): number[] {
  const n = x.length;
  if (n === 0) return [];
  const half = Math.floor(h.length / 2);
  // Odd-reflection extension by `half` samples on each side (falls back to constant if n === 1).
  const ext = new Float64Array(n + 2 * half);
  for (let i = 0; i < half; i++) {
    const srcIdx = Math.min(n - 1, half - i);
    ext[i] = n > 1 ? 2 * x[0] - x[srcIdx] : x[0];
  }
  for (let i = 0; i < n; i++) ext[half + i] = x[i];
  for (let i = 0; i < half; i++) {
    const srcIdx = Math.max(0, n - 2 - i);
    ext[half + n + i] = n > 1 ? 2 * x[n - 1] - x[srcIdx] : x[n - 1];
  }
  const out = new Array<number>(n).fill(0);
  const m = h.length;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < m; j++) s += ext[i + j] * h[m - 1 - j];
    out[i] = s;
  }
  return out;
}

function runOneCallBandFilter(
  fn: 'lowpass' | 'highpass' | 'bandpass' | 'bandstop',
  x: Vec,
  wpass: number | readonly [number, number],
  fsOrOpts?: number | BandFilterOptions,
  optsArg?: BandFilterOptions
): number[] | BandFilterWithDesignResult {
  const xx = numberVector(fn, x);
  let fs: number | undefined;
  let opts: BandFilterOptions = {};
  if (typeof fsOrOpts === 'number') {
    fs = fsOrOpts;
    if (optsArg !== undefined) opts = optsArg;
  } else if (typeof fsOrOpts === 'object' && fsOrOpts !== null) {
    opts = fsOrOpts;
  } else if (fsOrOpts !== undefined) {
    throw new TypeError(`${fn}: expected sampling rate fs or options object`);
  }

  if (fs !== undefined && (!Number.isFinite(fs) || !(fs > 0))) {
    throw new RangeError(`${fn}: fs must be a positive finite number (got ${fs})`);
  }
  const nyq = fs !== undefined ? fs / 2 : 1;

  const steepness = opts.steepness ?? 0.85;
  if (
    typeof steepness !== 'number' ||
    !Number.isFinite(steepness) ||
    !(steepness >= 0.5 && steepness < 1)
  ) {
    throw new RangeError(`${fn}: steepness must lie in [0.5, 1) (got ${steepness})`);
  }
  const stopAtten = opts.stopbandAttenuation ?? 60;
  if (typeof stopAtten !== 'number' || !Number.isFinite(stopAtten) || !(stopAtten > 0)) {
    throw new RangeError(
      `${fn}: stopbandAttenuation must be positive and finite (got ${stopAtten})`
    );
  }
  const mode = opts.impulseResponse ?? 'auto';
  if (mode !== 'auto' && mode !== 'fir' && mode !== 'iir') {
    throw new TypeError(`${fn}: impulseResponse must be 'auto', 'fir', or 'iir'`);
  }

  const isPair = fn === 'bandpass' || fn === 'bandstop';
  let wNorm: number[];
  if (isPair) {
    if (!Array.isArray(wpass) || wpass.length !== 2) {
      throw new RangeError(`${fn}: requires a [low, high] frequency pair`);
    }
    wNorm = [wpass[0] / nyq, wpass[1] / nyq];
    if (!(wNorm[0] > 0 && wNorm[0] < wNorm[1] && wNorm[1] < 1)) {
      throw new RangeError(`${fn}: frequency pair must satisfy 0 < f1 < f2 < ${nyq}`);
    }
  } else {
    if (typeof wpass !== 'number' || !Number.isFinite(wpass)) {
      throw new TypeError(`${fn}: requires a scalar cutoff frequency`);
    }
    const f = wpass / nyq;
    if (!(f > 0 && f < 1)) {
      throw new RangeError(`${fn}: cutoff frequency must satisfy 0 < f < ${nyq}`);
    }
    wNorm = [f];
  }

  if (xx.length === 0) {
    const emptyFilter = new DigitalFilter({ b: [1], a: [1], sampleRate: fs, responseType: fn });
    return opts.returnFilter ? { y: [], filter: emptyFilter } : [];
  }

  // Compute transition width and band edges from steepness (MATLAB steepness definition).
  let tw: number;
  let wpSpec: number | [number, number];
  let wsSpec: number | [number, number];
  let firCutoffs: number | [number, number];
  let passZero: boolean;

  if (fn === 'lowpass') {
    const fp = wNorm[0];
    tw = Math.max(0.01, (1 - steepness) * (1 - fp));
    const fsEdge = Math.min(0.995, fp + tw);
    wpSpec = fp;
    wsSpec = fsEdge;
    firCutoffs = 0.5 * (fp + fsEdge);
    passZero = true;
  } else if (fn === 'highpass') {
    const fp = wNorm[0];
    tw = Math.max(0.01, (1 - steepness) * fp);
    const fsEdge = Math.max(0.005, fp - tw);
    wpSpec = fp;
    wsSpec = fsEdge;
    firCutoffs = 0.5 * (fp + fsEdge);
    passZero = false;
  } else if (fn === 'bandpass') {
    const [fp1, fp2] = wNorm;
    const tw1 = Math.max(0.01, (1 - steepness) * fp1);
    const tw2 = Math.max(0.01, (1 - steepness) * (1 - fp2));
    tw = Math.min(tw1, tw2);
    const fs1 = Math.max(0.005, fp1 - tw1);
    const fs2 = Math.min(0.995, fp2 + tw2);
    wpSpec = [fp1, fp2];
    wsSpec = [fs1, fs2];
    firCutoffs = [0.5 * (fs1 + fp1), 0.5 * (fp2 + fs2)];
    passZero = false;
  } else {
    // bandstop: wNorm = [fs1, fs2] (stopband edges)
    const [fs1, fs2] = wNorm;
    const tw1 = Math.max(0.01, (1 - steepness) * fs1);
    const tw2 = Math.max(0.01, (1 - steepness) * (1 - fs2));
    tw = Math.min(tw1, tw2);
    const fp1 = Math.max(0.005, fs1 - tw1);
    const fp2 = Math.min(0.995, fs2 + tw2);
    wpSpec = [fp1, fp2];
    wsSpec = [fs1, fs2];
    firCutoffs = [0.5 * (fp1 + fs1), 0.5 * (fs2 + fp2)];
    passZero = true;
  }

  // Estimate Kaiser FIR length; choose FIR vs IIR per 'auto' 3x-length rule.
  const kOrd = kaiserord(Math.max(stopAtten, 10), tw);
  let firTaps = kOrd.numtaps;
  if (firTaps % 2 === 0) firTaps += 1; // odd Type I for exact integer delay & Nyquist pass
  const useFir = mode === 'fir' || (mode === 'auto' && xx.length > 3 * firTaps);

  if (useFir) {
    const b = firwin(firTaps, firCutoffs, {
      window: ['kaiser', kOrd.beta],
      pass_zero: passZero,
    });
    const y = applyZeroPhaseFir(xx, b);
    if (!opts.returnFilter) return y;
    return {
      y,
      filter: new DigitalFilter({
        b,
        a: [1],
        sampleRate: fs,
        responseType: `${fn}fir`,
        designMethod: 'kaiserwin',
      }),
    };
  }

  // Zero-phase elliptic IIR SOS path.
  const sos = iirdesign(wpSpec, wsSpec, 0.1, stopAtten, { ftype: 'ellip', output: 'sos' });
  const defaultPad = 3 * (2 * sos.length + 1);
  const safePad = xx.length > defaultPad ? undefined : Math.max(0, xx.length - 1);
  const y = sosfiltfilt(sos, xx, safePad !== undefined ? { padlen: safePad } : undefined);
  if (!opts.returnFilter) return y;
  return {
    y,
    filter: new DigitalFilter({
      sos,
      sampleRate: fs,
      responseType: `${fn}iir`,
      designMethod: 'ellip',
    }),
  };
}

/**
 * Filter a signal `x` with a zero-phase steepness-controlled lowpass filter,
 * matching MATLAB `lowpass(x, fpass, fs?, opts?)`.
 */
export function lowpass(
  x: Vec,
  fpass: number,
  fs?: number,
  opts?: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }
): number[];
export function lowpass(
  x: Vec,
  fpass: number,
  opts: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }
): number[];
export function lowpass(
  x: Vec,
  fpass: number,
  fs: number,
  opts: BandFilterOptions & { returnFilter: true }
): BandFilterWithDesignResult;
export function lowpass(
  x: Vec,
  fpass: number,
  opts: BandFilterOptions & { returnFilter: true }
): BandFilterWithDesignResult;
export function lowpass(
  x: Vec,
  fpass: number,
  fsOrOpts?: number | BandFilterOptions,
  opts?: BandFilterOptions
): number[] | BandFilterWithDesignResult {
  return runOneCallBandFilter('lowpass', x, fpass, fsOrOpts, opts);
}

/**
 * Filter a signal `x` with a zero-phase steepness-controlled highpass filter,
 * matching MATLAB `highpass(x, fpass, fs?, opts?)`.
 */
export function highpass(
  x: Vec,
  fpass: number,
  fs?: number,
  opts?: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }
): number[];
export function highpass(
  x: Vec,
  fpass: number,
  opts: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }
): number[];
export function highpass(
  x: Vec,
  fpass: number,
  fs: number,
  opts: BandFilterOptions & { returnFilter: true }
): BandFilterWithDesignResult;
export function highpass(
  x: Vec,
  fpass: number,
  opts: BandFilterOptions & { returnFilter: true }
): BandFilterWithDesignResult;
export function highpass(
  x: Vec,
  fpass: number,
  fsOrOpts?: number | BandFilterOptions,
  opts?: BandFilterOptions
): number[] | BandFilterWithDesignResult {
  return runOneCallBandFilter('highpass', x, fpass, fsOrOpts, opts);
}

/**
 * Filter a signal `x` with a zero-phase steepness-controlled bandpass filter,
 * matching MATLAB `bandpass(x, [f1, f2], fs?, opts?)`.
 */
export function bandpass(
  x: Vec,
  fpass: readonly [number, number],
  fs?: number,
  opts?: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }
): number[];
export function bandpass(
  x: Vec,
  fpass: readonly [number, number],
  opts: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }
): number[];
export function bandpass(
  x: Vec,
  fpass: readonly [number, number],
  fs: number,
  opts: BandFilterOptions & { returnFilter: true }
): BandFilterWithDesignResult;
export function bandpass(
  x: Vec,
  fpass: readonly [number, number],
  opts: BandFilterOptions & { returnFilter: true }
): BandFilterWithDesignResult;
export function bandpass(
  x: Vec,
  fpass: readonly [number, number],
  fsOrOpts?: number | BandFilterOptions,
  opts?: BandFilterOptions
): number[] | BandFilterWithDesignResult {
  return runOneCallBandFilter('bandpass', x, fpass, fsOrOpts, opts);
}

/**
 * Filter a signal `x` with a zero-phase steepness-controlled bandstop filter,
 * matching MATLAB `bandstop(x, [f1, f2], fs?, opts?)`.
 */
export function bandstop(
  x: Vec,
  fstop: readonly [number, number],
  fs?: number,
  opts?: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }
): number[];
export function bandstop(
  x: Vec,
  fstop: readonly [number, number],
  opts: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }
): number[];
export function bandstop(
  x: Vec,
  fstop: readonly [number, number],
  fs: number,
  opts: BandFilterOptions & { returnFilter: true }
): BandFilterWithDesignResult;
export function bandstop(
  x: Vec,
  fstop: readonly [number, number],
  opts: BandFilterOptions & { returnFilter: true }
): BandFilterWithDesignResult;
export function bandstop(
  x: Vec,
  fstop: readonly [number, number],
  fsOrOpts?: number | BandFilterOptions,
  opts?: BandFilterOptions
): number[] | BandFilterWithDesignResult {
  return runOneCallBandFilter('bandstop', x, fstop, fsOrOpts, opts);
}
