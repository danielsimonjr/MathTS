/**
 * Advanced IIR filter design: Bessel/Thomson prototypes & filters (`besselap`,
 * `bessel`, `besself`, `BesselFilterModel`), unified IIR entry points
 * (`iirfilter`, `iirdesign`), and impulse-invariance discretization (`impinvar`).
 *
 * Matches `scipy.signal` (`besselap`, `bessel`, `iirfilter`, `iirdesign`),
 * MATLAB (`besself`, `impinvar`), and Mathematica (`BesselFilterModel`).
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertLoopOrder } from '../../shared/limits.js';
import { buttap } from './filter-design.js';
import { cheb1ap, cheb1ord, cheb2ap, cheb2ord, buttord, ellipap, ellipord } from './iir-design.js';
import {
  cAdd,
  cDiv,
  cMul,
  cSub,
  designFromAnalogProto,
  parseIirDesignArgs,
  polyFromRoots,
  polyRootsAberth,
  productOf,
  trimLeadingZeros,
  validateIirOrder,
  type BaFilter,
  type FilterBtype,
  type FilterOutput,
  type IirDesignOptions,
  type IirDesignResult,
  type RealVec,
  type ZpkFilter,
} from './filter-transforms.js';

/** Normalization mode for Bessel filter prototypes (`scipy.signal.bessel`). */
export type BesselNorm = 'phase' | 'delay' | 'mag';

/** Options for {@link bessel} and {@link besself}. */
export interface BesselDesignOptions extends IirDesignOptions {
  /** Critical frequency normalization: `'phase'` (SciPy default), `'delay'` (MATLAB default), or `'mag'` (-3 dB). */
  norm?: BesselNorm;
}

/** Result of Mathematica-compatible {@link BesselFilterModel}. */
export interface BesselFilterModelResult {
  /** Numerator polynomial coefficients (highest power of `s` first). */
  b: number[];
  /** Denominator polynomial coefficients (highest power of `s` first). */
  a: number[];
  /** Analog zeros (always empty for all-pole Bessel filters). */
  z: Complex[];
  /** Analog poles in the left half-plane. */
  p: Complex[];
  /** Analog transfer-function gain. */
  k: number;
  /** Filter order. */
  order: number;
  /** Cutoff frequency `wn` (rad/s). */
  cutoff: number;
  /** Always `true` (continuous-time analog model). */
  analog: true;
}

/** Filter family selector for {@link iirfilter} and {@link iirdesign}. */
export type IirFamily = 'butter' | 'cheby1' | 'cheby2' | 'ellip' | 'bessel';

/** Options for {@link iirfilter}, matching `scipy.signal.iirfilter`. */
export interface IirFilterOptions extends IirDesignOptions {
  /** Passband ripple in dB (required for `'cheby1'` and `'ellip'`). */
  rp?: number;
  /** Stopband attenuation in dB (required for `'cheby2'` and `'ellip'`). */
  rs?: number;
  /** Filter family: `'butter'` (default), `'cheby1'`, `'cheby2'`, `'ellip'`, or `'bessel'`. */
  ftype?: IirFamily;
  /** Bessel normalization (only used when `ftype === 'bessel'`, default `'phase'`). */
  norm?: BesselNorm;
}

/** Options for {@link iirdesign}, matching `scipy.signal.iirdesign`. */
export interface IirDesignSpecOptions {
  /** When `true`, frequencies are analog angular frequencies (rad/s); default `false`. */
  analog?: boolean;
  /** Filter family: `'ellip'` (default), `'butter'`, `'cheby1'`, or `'cheby2'`. */
  ftype?: Exclude<IirFamily, 'bessel'>;
  /** Output form: `'ba'` (default), `'zpk'`, or `'sos'`. */
  output?: FilterOutput;
  /** Sampling frequency of the digital system (default normalized `fs = 2`). */
  fs?: number;
}

// ---------------------------------------------------------------------------
// Reverse Bessel polynomial roots via 3-term recurrence + Aberth-Ehrlich
// ---------------------------------------------------------------------------

/**
 * Evaluate the reverse Bessel polynomial `theta_N(s)` and its derivative `theta'_N(s)`
 * directly via the stable 3-term recurrence (no large monomial coefficient overflow):
 * `theta_0 = 1`, `theta_1 = s + 1`, `theta_n = (2n - 1) theta_{n-1} + s^2 theta_{n-2}`.
 * Scales intermediate values periodically so large orders stay finite.
 */
function evalReverseBessel(
  N: number,
  sr: number,
  si: number
): { pr: number; pi: number; dr: number; di: number } {
  // theta_0(s) = 1, theta'_0(s) = 0
  let p0r = 1;
  let p0i = 0;
  let d0r = 0;
  let d0i = 0;
  // theta_1(s) = s + 1, theta'_1(s) = 1
  let p1r = sr + 1;
  let p1i = si;
  let d1r = 1;
  let d1i = 0;

  if (N === 1) return { pr: p1r, pi: p1i, dr: d1r, di: d1i };

  const s2r = sr * sr - si * si;
  const s2i = 2 * sr * si;

  for (let n = 2; n <= N; n++) {
    const c = 2 * n - 1;
    // p_n = c * p_{n-1} + s^2 * p_{n-2}
    const pnr = c * p1r + (s2r * p0r - s2i * p0i);
    const pni = c * p1i + (s2r * p0i + s2i * p0r);
    // d_n = c * d_{n-1} + 2 * s * p_{n-2} + s^2 * d_{n-2}
    const dnr = c * d1r + 2 * (sr * p0r - si * p0i) + (s2r * d0r - s2i * d0i);
    const dni = c * d1i + 2 * (sr * p0i + si * p0r) + (s2r * d0i + s2i * d0r);

    p0r = p1r;
    p0i = p1i;
    d0r = d1r;
    d0i = d1i;
    p1r = pnr;
    p1i = pni;
    d1r = dnr;
    d1i = dni;

    // Rescale both pairs by the same power of 2 to keep values well inside float64 range.
    const mag = Math.max(Math.abs(p1r), Math.abs(p1i), Math.abs(d1r), Math.abs(d1i));
    if (mag > 1e100 || (mag > 0 && mag < 1e-100)) {
      const inv = 1 / mag;
      p0r *= inv;
      p0i *= inv;
      d0r *= inv;
      d0i *= inv;
      p1r *= inv;
      p1i *= inv;
      d1r *= inv;
      d1i *= inv;
    }
  }
  return { pr: p1r, pi: p1i, dr: d1r, di: d1i };
}

/** Find all `N` left-half-plane roots of the reverse Bessel polynomial `theta_N(s)`. */
function reverseBesselRoots(N: number): Complex[] {
  if (N === 0) return [];
  if (N === 1) return [new Complex(-1, 0)];
  if (N === 2) return [new Complex(-1.5, Math.sqrt(3) / 2), new Complex(-1.5, -Math.sqrt(3) / 2)];

  // Initial estimates distributed on the left-half-plane arc of radius ~N + 0.5.
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  const radius = N + 0.5;
  for (let k = 0; k < N; k++) {
    const theta = ((k + 0.5) / N - 0.5) * Math.PI * 0.92 + 0.013 * ((k % 3) - 1);
    re[k] = -radius * Math.cos(theta);
    im[k] = radius * Math.sin(theta);
  }

  // Aberth-Ehrlich simultaneous iteration using direct recurrence evaluation.
  for (let iter = 0; iter < 500; iter++) {
    let maxStep = 0;
    for (let k = 0; k < N; k++) {
      const zr = re[k];
      const zi = im[k];
      const { pr, pi, dr, di } = evalReverseBessel(N, zr, zi);
      const dDen = dr * dr + di * di;
      if (dDen === 0) continue;
      const wr = (pr * dr + pi * di) / dDen;
      const wi = (pi * dr - pr * di) / dDen;

      let sr = 0;
      let si = 0;
      for (let j = 0; j < N; j++) {
        if (j === k) continue;
        const xr = zr - re[j];
        const xi = zi - im[j];
        const xDen = xr * xr + xi * xi;
        if (xDen > 0) {
          sr += xr / xDen;
          si -= xi / xDen;
        }
      }
      const denr = 1 - (wr * sr - wi * si);
      const deni = -(wr * si + wi * sr);
      const denMag2 = denr * denr + deni * deni;
      if (denMag2 === 0) continue;
      const stepr = (wr * denr + wi * deni) / denMag2;
      const stepi = (wi * denr - wr * deni) / denMag2;
      re[k] -= stepr;
      im[k] -= stepi;
      const stepMag = Math.hypot(stepr, stepi);
      if (stepMag > maxStep) maxStep = stepMag;
    }
    if (maxStep < 1e-14) break;
  }

  const roots: Complex[] = [];
  for (let k = 0; k < N; k++) {
    const cleanIm = Math.abs(im[k]) < 1e-12 * Math.max(1, Math.abs(re[k])) ? 0 : im[k];
    roots.push(new Complex(re[k], cleanIm));
  }
  // Sort to match SciPy's phase-ordered pole layout (descending angle / paired conjugates).
  roots.sort((a, b) => Math.atan2(b.im, -b.re) - Math.atan2(a.im, -a.re));
  return roots;
}

/** Find the -3 dB cutoff frequency `w3dB` of an all-pole filter with poles `p` (DC gain = 1). */
function besselMagCutoff(poles: readonly Complex[]): number {
  // Solve f(w) = sum_i ln(|jw - p_i|^2 / |p_i|^2) - ln(2) = 0 for w > 0.
  const ln2 = Math.LN2;
  const f = (w: number): number => {
    let sum = 0;
    for (const p of poles) {
      const p2 = p.re * p.re + p.im * p.im;
      const d2 = p.re * p.re + (w - p.im) * (w - p.im);
      sum += Math.log(d2 / p2);
    }
    return sum - ln2;
  };
  let lo = 0;
  let hi = 1;
  while (f(hi) < 0) hi *= 2;
  // Bisection + Newton hybrid for full 53-bit precision.
  for (let i = 0; i < 100; i++) {
    const mid = 0.5 * (lo + hi);
    if (hi - lo <= 1e-15 * Math.max(1, mid)) return mid;
    if (f(mid) < 0) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/**
 * Analog lowpass Bessel/Thomson filter prototype of order `N`, matching
 * `scipy.signal.besselap(N, norm)` and MATLAB `besselap(N)`.
 *
 * `norm` selects the critical-frequency normalization:
 * - `'phase'` (default, matching SciPy): matched high-frequency asymptotes (`k = 1`)
 * - `'delay'` (matching MATLAB `besselap` / Mathematica): unit group delay at DC
 * - `'mag'`: -3 dB magnitude at `w = 1` rad/s
 *
 * @param N - Filter order (non-negative integer)
 * @param norm - Normalization convention (`'phase'`, `'delay'`, or `'mag'`)
 * @returns `{ z, p, k }`
 */
export function besselap(N: number, norm: BesselNorm = 'phase'): ZpkFilter {
  if (typeof N !== 'number') {
    throw new TypeError(`besselap: order N must be a non-negative integer (got ${typeof N})`);
  }
  if (!Number.isInteger(N) || N < 0) {
    throw new RangeError('besselap: order N must be a non-negative integer');
  }
  assertLoopOrder('besselap', 'N', N, 100);
  if (norm !== 'phase' && norm !== 'delay' && norm !== 'mag') {
    throw new TypeError(
      `besselap: norm must be 'phase', 'delay', or 'mag' (got ${JSON.stringify(norm)})`
    );
  }
  if (N === 0) return { z: [], p: [], k: 1 };

  const rawPoles = reverseBesselRoots(N);

  if (norm === 'delay') {
    // theta_N(0) = (2N - 1)!! = prod_{m=1}^N (2m - 1).
    let k = 1;
    for (let m = 1; m <= N; m++) k *= 2 * m - 1;
    return { z: [], p: rawPoles, k };
  }

  if (norm === 'phase') {
    // Matched asymptotes: scale poles by a0^(-1/N) so k = 1.
    let logA0 = 0;
    for (let m = 1; m <= N; m++) logA0 += Math.log(2 * m - 1);
    const scale = Math.exp(-logA0 / N);
    const p = rawPoles.map((r) => new Complex(r.re * scale, r.im * scale));
    return { z: [], p, k: 1 };
  }

  // norm === 'mag': normalize so |H(j * 1)| = 1 / sqrt(2).
  const w3db = besselMagCutoff(rawPoles);
  const p = rawPoles.map((r) => new Complex(r.re / w3db, r.im / w3db));
  const k = productOf(p, (pv) => pv.negate()).re;
  return { z: [], p, k };
}

function extractBesselNorm(
  btypeOrOpts: FilterBtype | string | BesselDesignOptions | undefined,
  optsOrDomain: BesselDesignOptions | 's' | 'z' | undefined,
  defaultNorm: BesselNorm
): BesselNorm {
  if (
    typeof optsOrDomain === 'object' &&
    optsOrDomain !== null &&
    optsOrDomain.norm !== undefined
  ) {
    return optsOrDomain.norm;
  }
  if (typeof btypeOrOpts === 'object' && btypeOrOpts !== null && btypeOrOpts.norm !== undefined) {
    return btypeOrOpts.norm;
  }
  return defaultNorm;
}

/**
 * Bessel/Thomson digital and analog filter design, matching `scipy.signal.bessel`.
 *
 * Maximally flat group delay in the passband. Supports `btype`, `analog`,
 * `output: 'ba' | 'zpk' | 'sos'`, `norm: 'phase' | 'delay' | 'mag'` (default `'phase'`),
 * and `fs`.
 */
export function bessel(
  N: number,
  Wn: number | readonly number[],
  btype?: FilterBtype | string,
  opts?: (Omit<BesselDesignOptions, 'output'> & { output?: 'ba' }) | 's' | 'z'
): BaFilter;
export function bessel(
  N: number,
  Wn: number | readonly number[],
  opts: Omit<BesselDesignOptions, 'output'> & { output?: 'ba' }
): BaFilter;
export function bessel(
  N: number,
  Wn: number | readonly number[],
  opts: Omit<BesselDesignOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function bessel(
  N: number,
  Wn: number | readonly number[],
  btype: FilterBtype | string,
  opts: Omit<BesselDesignOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function bessel(
  N: number,
  Wn: number | readonly number[],
  opts: Omit<BesselDesignOptions, 'output'> & { output: 'sos' }
): number[][];
export function bessel(
  N: number,
  Wn: number | readonly number[],
  btype: FilterBtype | string,
  opts: Omit<BesselDesignOptions, 'output'> & { output: 'sos' }
): number[][];
export function bessel(
  N: number,
  Wn: number | readonly number[],
  btypeOrOpts?: FilterBtype | string | BesselDesignOptions,
  optsOrDomain?: BesselDesignOptions | 's' | 'z'
): IirDesignResult;
export function bessel(
  N: number,
  Wn: number | readonly number[],
  btypeOrOpts?: FilterBtype | string | BesselDesignOptions,
  optsOrDomain?: BesselDesignOptions | 's' | 'z'
): IirDesignResult {
  validateIirOrder('bessel', N, 100);
  const resolved = parseIirDesignArgs('bessel', btypeOrOpts, optsOrDomain);
  const norm = extractBesselNorm(btypeOrOpts, optsOrDomain, 'phase');
  return designFromAnalogProto('bessel', besselap(N, norm), Wn, resolved);
}

/**
 * Analog Bessel filter design, matching MATLAB `besself(N, Wo, ftype?)`.
 *
 * Defaults to `analog: true` and `norm: 'delay'` (unit group delay at `Wo`),
 * matching MATLAB/Octave `besself`.
 */
export function besself(
  N: number,
  Wo: number | readonly number[],
  btype?: FilterBtype | string,
  opts?: Omit<BesselDesignOptions, 'output'> & { output?: 'ba' }
): BaFilter;
export function besself(
  N: number,
  Wo: number | readonly number[],
  opts: Omit<BesselDesignOptions, 'output'> & { output?: 'ba' }
): BaFilter;
export function besself(
  N: number,
  Wo: number | readonly number[],
  opts: Omit<BesselDesignOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function besself(
  N: number,
  Wo: number | readonly number[],
  btype: FilterBtype | string,
  opts: Omit<BesselDesignOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function besself(
  N: number,
  Wo: number | readonly number[],
  btypeOrOpts?: FilterBtype | string | BesselDesignOptions,
  opts?: BesselDesignOptions
): IirDesignResult;
export function besself(
  N: number,
  Wo: number | readonly number[],
  btypeOrOpts?: FilterBtype | string | BesselDesignOptions,
  opts?: BesselDesignOptions
): IirDesignResult {
  validateIirOrder('besself', N, 100);
  const defaultBtype: FilterBtype = Array.isArray(Wo) && Wo.length === 2 ? 'bandpass' : 'low';
  const resolved = parseIirDesignArgs('besself', btypeOrOpts, opts, {
    analog: true,
    btype: defaultBtype,
  });
  const norm = extractBesselNorm(btypeOrOpts, opts, 'delay');
  return designFromAnalogProto('besself', besselap(N, norm), Wo, resolved);
}

/**
 * Mathematica-compatible analog Bessel filter model (`BesselFilterModel[n, wn]`).
 *
 * Designs a continuous-time order-`N` lowpass Bessel filter with cutoff frequency `wn`
 * (rad/s, default `1`) and delay normalization `H(s) = theta_N(0) / theta_N(s / wn)`,
 * returning both transfer-function (`{ b, a }`) and ZPK (`{ z, p, k }`) forms.
 *
 * @param N - Filter order (positive integer)
 * @param wn - Cutoff angular frequency in rad/s (default `1`)
 * @param opts - Optional `{ btype?, norm? }`
 * @returns Structured analog filter model
 */
export function BesselFilterModel(
  N: number,
  wn: number | readonly number[] = 1,
  opts?: { btype?: FilterBtype | string; norm?: BesselNorm }
): BesselFilterModelResult {
  validateIirOrder('BesselFilterModel', N, 100);
  const norm = opts?.norm ?? 'delay';
  const defaultBtype: FilterBtype = Array.isArray(wn) && wn.length === 2 ? 'bandpass' : 'low';
  const resolvedBase = parseIirDesignArgs(
    'BesselFilterModel',
    opts?.btype ?? defaultBtype,
    undefined,
    {
      analog: true,
      btype: defaultBtype,
    }
  );
  const proto = besselap(N, norm);
  const zpk = designFromAnalogProto('BesselFilterModel', proto, wn, {
    ...resolvedBase,
    output: 'zpk',
  }) as ZpkFilter;
  const ba = designFromAnalogProto('BesselFilterModel', proto, wn, {
    ...resolvedBase,
    output: 'ba',
  }) as BaFilter;
  const cutoff = typeof wn === 'number' ? wn : Math.sqrt(wn[0] * wn[1]);
  return {
    b: ba.b,
    a: ba.a,
    z: zpk.z,
    p: zpk.p,
    k: zpk.k,
    order: N,
    cutoff,
    analog: true,
  };
}

// ---------------------------------------------------------------------------
// Unified IIR filter design (`iirfilter`, `iirdesign`)
// ---------------------------------------------------------------------------

/**
 * General IIR digital and analog filter design given order `N` and critical
 * frequencies `Wn`, matching `scipy.signal.iirfilter`.
 *
 * @param N - Filter order (positive integer)
 * @param Wn - Critical frequency (scalar) or `[low, high]` band edges
 * @param opts - `{ rp?, rs?, btype?, analog?, ftype?, output?, fs?, norm? }`
 * @returns `{ b, a }` (default), `{ z, p, k }` (`output: 'zpk'`), or `number[][]` (`output: 'sos'`)
 */
export function iirfilter(
  N: number,
  Wn: number | readonly number[],
  opts?: Omit<IirFilterOptions, 'output'> & { output?: 'ba' }
): BaFilter;
export function iirfilter(
  N: number,
  Wn: number | readonly number[],
  opts: Omit<IirFilterOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function iirfilter(
  N: number,
  Wn: number | readonly number[],
  opts: Omit<IirFilterOptions, 'output'> & { output: 'sos' }
): number[][];
export function iirfilter(
  N: number,
  Wn: number | readonly number[],
  opts?: IirFilterOptions
): IirDesignResult;
export function iirfilter(
  N: number,
  Wn: number | readonly number[],
  opts: IirFilterOptions = {}
): IirDesignResult {
  const ftype = opts.ftype ?? 'butter';
  validateIirOrder('iirfilter', N, ftype === 'bessel' ? 100 : 1000);
  const defaultBtype: FilterBtype = Array.isArray(Wn) && Wn.length === 2 ? 'bandpass' : 'low';
  const resolved = parseIirDesignArgs('iirfilter', opts, undefined, { btype: defaultBtype });

  let proto: ZpkFilter;
  switch (ftype) {
    case 'butter':
      proto = buttap(N);
      break;
    case 'cheby1':
      if (opts.rp === undefined) {
        throw new RangeError('iirfilter: rp (passband ripple, dB) is required for cheby1');
      }
      proto = cheb1ap(N, opts.rp);
      break;
    case 'cheby2':
      if (opts.rs === undefined) {
        throw new RangeError('iirfilter: rs (stopband attenuation, dB) is required for cheby2');
      }
      proto = cheb2ap(N, opts.rs);
      break;
    case 'ellip':
      if (opts.rp === undefined || opts.rs === undefined) {
        throw new RangeError('iirfilter: rp and rs are required for ellip');
      }
      proto = ellipap(N, opts.rp, opts.rs);
      break;
    case 'bessel':
      proto = besselap(N, opts.norm ?? 'phase');
      break;
    default:
      throw new TypeError(`iirfilter: unknown filter family ftype=${JSON.stringify(ftype)}`);
  }

  return designFromAnalogProto('iirfilter', proto, Wn, resolved);
}

/**
 * Complete IIR filter design from passband/stopband frequency and ripple specs,
 * matching `scipy.signal.iirdesign`.
 *
 * Automatically determines the minimum filter order and critical frequencies via
 * `buttord`/`cheb1ord`/`cheb2ord`/`ellipord`, then designs the filter via {@link iirfilter}.
 *
 * @param wp - Passband edge frequency (scalar) or `[low, high]` pair
 * @param ws - Stopband edge frequency (scalar) or `[low, high]` pair
 * @param gpass - Maximum loss in the passband (dB, positive)
 * @param gstop - Minimum attenuation in the stopband (dB, `> gpass`)
 * @param opts - `{ analog?, ftype?, output?, fs? }` (default `ftype = 'ellip'`, `output = 'ba'`)
 * @returns `{ b, a }` (default), `{ z, p, k }` (`output: 'zpk'`), or `number[][]` (`output: 'sos'`)
 */
export function iirdesign(
  wp: number | readonly [number, number],
  ws: number | readonly [number, number],
  gpass: number,
  gstop: number,
  opts?: Omit<IirDesignSpecOptions, 'output'> & { output?: 'ba' }
): BaFilter;
export function iirdesign(
  wp: number | readonly [number, number],
  ws: number | readonly [number, number],
  gpass: number,
  gstop: number,
  opts: Omit<IirDesignSpecOptions, 'output'> & { output: 'zpk' }
): ZpkFilter;
export function iirdesign(
  wp: number | readonly [number, number],
  ws: number | readonly [number, number],
  gpass: number,
  gstop: number,
  opts: Omit<IirDesignSpecOptions, 'output'> & { output: 'sos' }
): number[][];
export function iirdesign(
  wp: number | readonly [number, number],
  ws: number | readonly [number, number],
  gpass: number,
  gstop: number,
  opts?: IirDesignSpecOptions
): IirDesignResult;
export function iirdesign(
  wp: number | readonly [number, number],
  ws: number | readonly [number, number],
  gpass: number,
  gstop: number,
  opts: IirDesignSpecOptions = {}
): IirDesignResult {
  const ftype = opts.ftype ?? 'ellip';
  const analog = opts.analog ?? false;
  const output = opts.output ?? 'ba';
  const fs = opts.fs;

  const isPair = Array.isArray(wp);
  const wp0 = isPair ? wp[0] : wp;
  const ws0 = Array.isArray(ws) ? ws[0] : ws;
  const btype: FilterBtype = isPair
    ? wp0 < ws0
      ? 'bandstop'
      : 'bandpass'
    : wp0 < ws0
      ? 'low'
      : 'high';

  const ordOpts = { analog, fs };
  let ordRes: { N: number; Wn: number | [number, number] };
  switch (ftype) {
    case 'butter':
      ordRes = isPair
        ? buttord(
            wp as readonly [number, number],
            ws as readonly [number, number],
            gpass,
            gstop,
            ordOpts
          )
        : buttord(wp as number, ws as number, gpass, gstop, ordOpts);
      break;
    case 'cheby1':
      ordRes = isPair
        ? cheb1ord(
            wp as readonly [number, number],
            ws as readonly [number, number],
            gpass,
            gstop,
            ordOpts
          )
        : cheb1ord(wp as number, ws as number, gpass, gstop, ordOpts);
      break;
    case 'cheby2':
      ordRes = isPair
        ? cheb2ord(
            wp as readonly [number, number],
            ws as readonly [number, number],
            gpass,
            gstop,
            ordOpts
          )
        : cheb2ord(wp as number, ws as number, gpass, gstop, ordOpts);
      break;
    case 'ellip':
      ordRes = isPair
        ? ellipord(
            wp as readonly [number, number],
            ws as readonly [number, number],
            gpass,
            gstop,
            ordOpts
          )
        : ellipord(wp as number, ws as number, gpass, gstop, ordOpts);
      break;
    default:
      throw new TypeError(`iirdesign: unknown filter family ftype=${JSON.stringify(ftype)}`);
  }

  return iirfilter(ordRes.N, ordRes.Wn, {
    rp: gpass,
    rs: gstop,
    btype,
    analog,
    ftype,
    output,
    fs,
  });
}

// ---------------------------------------------------------------------------
// Impulse invariance analog-to-digital conversion (`impinvar`)
// ---------------------------------------------------------------------------

/** Complex polynomial multiplication (descending powers). */
function cPolyMul(a: readonly Complex[], b: readonly Complex[]): Complex[] {
  const res = Array.from({ length: a.length + b.length - 1 }, () => new Complex(0, 0));
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      res[i + j] = cAdd(res[i + j], cMul(a[i], b[j]));
    }
  }
  return res;
}

/** Complex linear solve via Gaussian elimination with partial pivoting. */
function solveComplexLinear(AIn: Complex[][], bIn: Complex[]): Complex[] {
  const n = bIn.length;
  const A = AIn.map((row) => row.map((v) => new Complex(v.re, v.im)));
  const b = bIn.map((v) => new Complex(v.re, v.im));
  for (let col = 0; col < n; col++) {
    let piv = col;
    let best = Math.hypot(A[col][col].re, A[col][col].im);
    for (let r = col + 1; r < n; r++) {
      const m = Math.hypot(A[r][col].re, A[r][col].im);
      if (m > best) {
        best = m;
        piv = r;
      }
    }
    if (best < 1e-15) {
      throw new RangeError('impinvar: singular partial-fraction system');
    }
    if (piv !== col) {
      [A[col], A[piv]] = [A[piv], A[col]];
      [b[col], b[piv]] = [b[piv], b[col]];
    }
    const pivVal = A[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = cDiv(A[r][col], pivVal);
      if (factor.re === 0 && factor.im === 0) continue;
      for (let c = col; c < n; c++) {
        A[r][c] = cSub(A[r][c], cMul(factor, A[col][c]));
      }
      b[r] = cSub(b[r], cMul(factor, b[col]));
    }
  }
  const x = Array.from({ length: n }, () => new Complex(0, 0));
  for (let r = n - 1; r >= 0; r--) {
    let sum = b[r];
    for (let c = r + 1; c < n; c++) {
      sum = cSub(sum, cMul(A[r][c], x[c]));
    }
    x[r] = cDiv(sum, A[r][r]);
  }
  return x;
}

/** Continuous-time partial fraction expansion `B(s)/A(s) = sum_i r_i / (s - p_i)^{m_i}`. */
function continuousResidue(
  b: readonly number[],
  a: readonly number[],
  tol: number
): { poles: Complex[]; mults: number[]; residues: Complex[] } {
  const aTrim = trimLeadingZeros(a);
  const bTrim = trimLeadingZeros(b);
  const a0 = aTrim[0];
  const an = aTrim.map((v) => v / a0);
  const bn = bTrim.map((v) => v / a0);
  const N = an.length - 1;

  const rawPoles = polyRootsAberth(an);
  // Group repeated poles within relative tolerance `tol`.
  const used = new Array<boolean>(N).fill(false);
  const clusters: { pole: Complex; mult: number }[] = [];
  for (let i = 0; i < N; i++) {
    if (used[i]) continue;
    used[i] = true;
    let sumRe = rawPoles[i].re;
    let sumIm = rawPoles[i].im;
    let cnt = 1;
    const scale = Math.max(1, Math.hypot(rawPoles[i].re, rawPoles[i].im));
    for (let j = i + 1; j < N; j++) {
      if (used[j]) continue;
      if (
        Math.hypot(rawPoles[j].re - rawPoles[i].re, rawPoles[j].im - rawPoles[i].im) <=
        tol * scale
      ) {
        used[j] = true;
        sumRe += rawPoles[j].re;
        sumIm += rawPoles[j].im;
        cnt++;
      }
    }
    clusters.push({ pole: new Complex(sumRe / cnt, sumIm / cnt), mult: cnt });
  }

  // Build exact linear system in monomial basis s^(N-1) .. s^0:
  // sum_{c} sum_{m=1..mult_c} r_{c,m} * A(s) / (s - p_c)^m = B(s).
  const cols: Complex[][] = [];
  const poles: Complex[] = [];
  const mults: number[] = [];

  for (let ci = 0; ci < clusters.length; ci++) {
    const { pole, mult } = clusters[ci];
    // Compute product of all other factors prod_{j != ci} (s - p_j)^{mult_j}.
    let other: Complex[] = [new Complex(1, 0)];
    for (let cj = 0; cj < clusters.length; cj++) {
      if (cj === ci) continue;
      const lin = [new Complex(1, 0), clusters[cj].pole.negate()];
      for (let t = 0; t < clusters[cj].mult; t++) other = cPolyMul(other, lin);
    }
    const linSelf = [new Complex(1, 0), pole.negate()];
    for (let m = 1; m <= mult; m++) {
      let poly = other;
      for (let t = 0; t < mult - m; t++) poly = cPolyMul(poly, linSelf);
      // Left-pad to length N (degree N - 1).
      const col = Array.from({ length: N }, (_, idx) => {
        const offset = N - poly.length;
        return idx < offset ? new Complex(0, 0) : poly[idx - offset];
      });
      cols.push(col);
      poles.push(pole);
      mults.push(m);
    }
  }

  const rhs = Array.from({ length: N }, (_, idx) => {
    const offset = N - bn.length;
    return idx < offset ? new Complex(0, 0) : new Complex(bn[idx - offset], 0);
  });
  const mat: Complex[][] = Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) => cols[c][r])
  );
  const residues = solveComplexLinear(mat, rhs);
  return { poles, mults, residues };
}

/**
 * Eulerian polynomial `A_k(x)` coefficients in ascending powers of `x`, used in the
 * exact z-transform of `t^{m-1} e^{p t}` for impulse invariance with repeated poles:
 * `sum_{n>=0} n^k w^n = (w * A_k(w)) / (1 - w)^{k+1}` for `k >= 1`.
 */
function eulerianPoly(k: number): number[] {
  if (k === 0) return [1];
  // Recurrence: A(k, j) = (j + 1) A(k-1, j) + (k - j) A(k-1, j-1).
  let prev = [1];
  for (let n = 2; n <= k; n++) {
    const next = new Array<number>(n).fill(0);
    for (let j = 0; j < n; j++) {
      const a = j < prev.length ? (j + 1) * prev[j] : 0;
      const b = j > 0 ? (n - j) * prev[j - 1] : 0;
      next[j] = a + b;
    }
    prev = next;
  }
  return prev;
}

/**
 * Impulse-invariance analog-to-digital filter conversion, matching MATLAB `impinvar`.
 *
 * Converts a strictly proper continuous-time filter `H(s) = B(s) / A(s)` to a
 * discrete-time filter `H_d(z) = b(z^{-1}) / a(z^{-1})` whose impulse response
 * samples the scaled analog impulse response: `h_d[n] = (1 / fs) * h_a(n / fs)`.
 *
 * @param b - Analog numerator coefficients (highest power of `s` first)
 * @param a - Analog denominator coefficients (highest power of `s` first)
 * @param fs - Sampling frequency in Hz (default `1`)
 * @param tol - Relative tolerance for grouping repeated poles (default `1e-3`)
 * @returns Digital filter `{ b, a }` normalized so `a[0] = 1`
 */
export function impinvar(b: RealVec, a: RealVec, fs = 1, tol = 1e-3): BaFilter {
  const bv = numberVector('impinvar', b);
  const av = numberVector('impinvar', a);
  if (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0)) {
    throw new RangeError(`impinvar: fs must be a positive finite number (got ${fs})`);
  }
  if (typeof tol !== 'number' || !Number.isFinite(tol) || !(tol > 0)) {
    throw new RangeError(`impinvar: tol must be a positive finite number (got ${tol})`);
  }
  const bTrim = trimLeadingZeros(bv);
  const aTrim = trimLeadingZeros(av);
  if (aTrim.length === 0 || aTrim[0] === 0) {
    throw new RangeError('impinvar: denominator a must have a non-zero leading coefficient');
  }
  if (bTrim.length >= aTrim.length) {
    throw new RangeError(
      'impinvar: analog transfer function must be strictly proper (deg(b) < deg(a))'
    );
  }

  const T = 1 / fs;
  const { poles, mults, residues } = continuousResidue(bTrim, aTrim, tol);
  const N = poles.length;

  // Digital poles z_i = exp(p_i * T)
  const zPoles = poles.map((p) => {
    const r = Math.exp(p.re * T);
    return new Complex(r * Math.cos(p.im * T), r * Math.sin(p.im * T));
  });

  // Denominator a(z^{-1}) = prod_{i=0}^{N-1} (1 - z_i z^{-1})
  // Note: polynomial coefficients in ascending powers of z^{-1} equal descending powers of z.
  const aOut = polyFromRoots(zPoles);

  // Sum numerator contributions in ascending powers of z^{-1}:
  // For term r / (s - p)^m -> T * (T^{m-1} / (m-1)!) * sum_{n>=0} n^{m-1} (z_p z^{-1})^n
  //   m = 1: T * r / (1 - z_p z^{-1})
  //   m >= 2: T^m / (m-1)! * r * (z_p z^{-1} * A_{m-1}(z_p z^{-1})) / (1 - z_p z^{-1})^m
  // Multiply each partial fraction by a(z^{-1}) = prod (1 - z_j z^{-1}).
  // Build unique pole clusters in z-plane matching the continuous clusters.
  const numAccum = Array.from({ length: N + 1 }, () => new Complex(0, 0));

  // Track which continuous indices belong to each cluster so we divide out (1 - z_p z^{-1})^m cleanly.
  let idx = 0;
  const clusterBounds: { start: number; count: number }[] = [];
  while (idx < N) {
    let count = 1;
    while (idx + count < N && mults[idx + count] === count + 1) count++;
    clusterBounds.push({ start: idx, count });
    idx += count;
  }

  for (let cb = 0; cb < clusterBounds.length; cb++) {
    const { start, count } = clusterBounds[cb];
    const zp = zPoles[start];
    // Product of all OTHER factors in ascending powers of z^{-1}: (1 - z_j z^{-1}).
    let other: Complex[] = [new Complex(1, 0)];
    for (let ob = 0; ob < clusterBounds.length; ob++) {
      if (ob === cb) continue;
      const oz = zPoles[clusterBounds[ob].start];
      const fac = [new Complex(1, 0), oz.negate()];
      for (let t = 0; t < clusterBounds[ob].count; t++) other = cPolyMul(other, fac);
    }
    const selfFac = [new Complex(1, 0), zp.negate()];

    let fact = 1;
    for (let m = 1; m <= count; m++) {
      if (m > 1) fact *= m - 1;
      const r = residues[start + m - 1];
      const scale = Math.pow(T, m) / fact;
      // Numerator of this term in ascending powers of z^{-1}.
      let termNum: Complex[];
      if (m === 1) {
        termNum = [new Complex(r.re * scale, r.im * scale)];
      } else {
        const eul = eulerianPoly(m - 1);
        // z_p z^{-1} * sum_{j=0}^{m-2} eul[j] * (z_p z^{-1})^j
        termNum = [new Complex(0, 0)];
        let zpPow = zp;
        for (let j = 0; j < eul.length; j++) {
          const coeff = cMul(r, new Complex(zpPow.re * eul[j] * scale, zpPow.im * eul[j] * scale));
          termNum.push(coeff);
          zpPow = cMul(zpPow, zp);
        }
      }
      // Multiply by other * (1 - z_p z^{-1})^(count - m).
      let poly = cPolyMul(termNum, other);
      for (let t = 0; t < count - m; t++) poly = cPolyMul(poly, selfFac);
      for (let k = 0; k < poly.length; k++) {
        numAccum[k] = cAdd(numAccum[k], poly[k]);
      }
    }
  }

  // Strip tiny trailing near-zero entry if degree < N (for strictly proper digital response length N).
  const bReal = numAccum.map((c) => c.re);
  let last = bReal.length - 1;
  while (last > 0 && Math.abs(bReal[last]) <= 1e-14 * Math.max(1, Math.abs(bReal[0]))) {
    last--;
  }
  const bOut = bReal.slice(0, last + 1);
  return { b: bOut, a: aOut };
}
