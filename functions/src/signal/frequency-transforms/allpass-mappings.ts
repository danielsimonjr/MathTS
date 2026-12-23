/**
 * Allpass mapping filters of the digital frequency transformations (MATLAB `allpasslp2lp`,
 * `allpasslp2hp`, `allpasslp2bp`, ..., `allpassshiftc`).
 *
 * A mapping filter is an allpass function `A(z) = N(z) / D(z)`, with `N` and `D` in powers of
 * `z^-1`. The transformed filter is `H(A(z))`: `z` is replaced by `A(z)`. `A` maps the unit circle
 * onto itself, so a feature of the prototype at the frequency `wo` moves to every frequency `wt`
 * with `A(e^(jπ wt)) = e^(jπ wo)`. All frequencies are fractions of the Nyquist frequency; the
 * complex mappings accept frequencies in `[-1, 1]`.
 *
 * Every mapping of order `M` has the form `s · Σ conj(c_k) z^-k / Σ c_(M-k) z^-k` with `c_0 = 1`.
 * The condition at one frequency is linear in the coefficients `c`, so a mapping through given
 * points is the solution of a linear system (Franchitti's allpass interpolation problem).
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { integerInRange, oneOf } from '../spectral/spectral-options.js';
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { solveDenseLinear } from '../../numeric/splines-and-interpolation/helpers.js';

/** Allpass mapping filter `num(z^-1) / den(z^-1)` with real (default) or complex coefficients. */
export interface AllpassMapping<T extends number | Complex = number> {
  /** Numerator coefficients in ascending powers of `z^-1`. */
  num: T[];
  /** Denominator coefficients in ascending powers of `z^-1`. */
  den: T[];
}

/** What the target filter has at zero frequency: the `'pass'` or the `'stop'` band of the prototype. */
export type MappingBand = 'pass' | 'stop';

const HALF_PI = Math.PI / 2;

/** Check a normalized frequency: `lo < w < hi`, or `lo <= w <= hi` with `closed`. */
function frequency(fn: string, name: string, w: unknown, lo: number, hi: number, closed = false) {
  if (typeof w !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number (got ${typeof w})`);
  }
  if (!(closed ? w >= lo && w <= hi : w > lo && w < hi)) {
    const range = closed ? `[${lo}, ${hi}]` : `(${lo}, ${hi})`;
    throw new RangeError(`${fn}: ${name} must be in ${range} (got ${w})`);
  }
  return w;
}

/** Read increasing frequencies in the open interval `(lo, hi)`. */
function frequencies(fn: string, name: string, w: unknown, lo: number, hi: number, sorted = true) {
  const list = numberVector(fn, w);
  list.forEach((v, i) => frequency(fn, `${name}[${i}]`, v, lo, hi, lo < 0));
  if (sorted && list.some((v, i) => i > 0 && !(v > list[i - 1]))) {
    throw new RangeError(`${fn}: ${name} must increase`);
  }
  return list;
}

function edgePair(fn: string, wt: unknown, lo: number, hi: number): [number, number] {
  const w = frequencies(fn, 'wt', wt, lo, hi);
  if (w.length !== 2) throw new RangeError(`${fn}: wt must be a pair of band edges`);
  if (w[1] - w[0] >= 2) throw new RangeError(`${fn}: the band edges must span less than 2`);
  return [w[0], w[1]];
}

/** Add multiples of 2 so that the phases `w` (in units of π) increase from `start`. */
function unwrapFrom(w: readonly number[], start: number): number[] {
  let last = start;
  return w.map((v) => {
    let u = v + 2 * Math.ceil((last - v) / 2);
    if (u <= last) u += 2;
    last = u;
    return u;
  });
}

/** Real mapping of order `wt.length` with the phase `phase[i]` (units of π) at `wt[i]`. */
function realInterpolation(
  fn: string,
  phase: readonly number[],
  wt: readonly number[],
  sign: 1 | -1
): AllpassMapping {
  const order = wt.length;
  const rows: number[][] = [];
  const rhs: number[] = [];
  wt.forEach((w, i) => {
    const theta = Math.PI * w;
    const psi = (order * theta + (sign < 0 ? Math.PI : 0) - Math.PI * phase[i]) / 2;
    rows.push(Array.from({ length: order }, (_, k) => Math.sin((k + 1) * theta - psi)));
    rhs.push(Math.sin(psi));
  });
  const c = [1, ...solveDenseLinear(rows, rhs, fn)];
  return { num: c.map((v) => sign * v), den: c.slice().reverse() };
}

/**
 * Complex mapping of order `wt.length / 2`. Its `2 M` coefficients and its phase factor are one
 * more unknown than there are conditions; the phase factor is set so that the mean phase of the
 * points and their mean frequency agree, which is the symmetric solution for one band.
 */
function complexInterpolation(
  fn: string,
  phase: readonly number[],
  wt: readonly number[]
): AllpassMapping<Complex> {
  const order = wt.length / 2;
  const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
  const beta = Math.PI * (mean(phase) - order * mean(wt));
  const rows: number[][] = [];
  const rhs: number[] = [];
  wt.forEach((w, i) => {
    const theta = Math.PI * w;
    const psi = (order * theta + beta - Math.PI * phase[i]) / 2;
    const row = new Array<number>(2 * order);
    for (let k = 1; k <= order; k++) {
      row[k - 1] = Math.sin(k * theta - psi);
      row[order + k - 1] = Math.cos(k * theta - psi);
    }
    rows.push(row);
    rhs.push(Math.sin(psi));
  });
  const x = solveDenseLinear(rows, rhs, fn);
  const c = [
    new Complex(1, 0),
    ...Array.from({ length: order }, (_, k) => new Complex(x[k], x[order + k])),
  ];
  const factor = Complex.fromPolar(1, beta);
  return {
    num: c.map((v) => new Complex(v.re, -v.im).multiply(factor)),
    den: c.slice().reverse(),
  };
}

/**
 * Real lowpass to lowpass mapping (first order), matching MATLAB `allpasslp2lp(Wo, Wt)`.
 *
 * `A(z) = (1 - α z^-1) / (z^-1 - α)` with `α = sin(π (wo - wt) / 2) / sin(π (wo + wt) / 2)`.
 *
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Frequency to which it moves, in `(0, 1)`
 * @returns The mapping filter, to use with {@link iirftransf} or {@link zpkftransf}
 * @example
 * const { num, den } = allpasslp2lp(0.5, 0.25);
 */
export function allpasslp2lp(wo: number, wt: number): AllpassMapping {
  const fn = 'allpasslp2lp';
  frequency(fn, 'wo', wo, 0, 1);
  frequency(fn, 'wt', wt, 0, 1);
  const alpha = Math.sin(HALF_PI * (wo - wt)) / Math.sin(HALF_PI * (wo + wt));
  return { num: [1, -alpha], den: [-alpha, 1] };
}

/**
 * Real lowpass to highpass mapping (first order), matching MATLAB `allpasslp2hp(Wo, Wt)`.
 *
 * `A(z) = -(1 + α z^-1) / (z^-1 + α)` with `α = -cos(π (wo + wt) / 2) / cos(π (wo - wt) / 2)`.
 *
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Frequency to which it moves, in `(0, 1)`
 */
export function allpasslp2hp(wo: number, wt: number): AllpassMapping {
  const fn = 'allpasslp2hp';
  frequency(fn, 'wo', wo, 0, 1);
  frequency(fn, 'wt', wt, 0, 1);
  const alpha = -Math.cos(HALF_PI * (wo + wt)) / Math.cos(HALF_PI * (wo - wt));
  return { num: [-1, -alpha], den: [alpha, 1] };
}

/**
 * Real lowpass to bandpass mapping (second order), matching MATLAB `allpasslp2bp(Wo, Wt)`: `-wo`
 * moves to `wt[0]` and `wo` to `wt[1]`.
 *
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges `[w1, w2]`, `0 < w1 < w2 < 1`
 */
export function allpasslp2bp(wo: number, wt: readonly number[]): AllpassMapping {
  const fn = 'allpasslp2bp';
  frequency(fn, 'wo', wo, 0, 1);
  return realInterpolation(fn, [2 - wo, 2 + wo], edgePair(fn, wt, 0, 1), -1);
}

/**
 * Real lowpass to bandstop mapping (second order), matching MATLAB `allpasslp2bs(Wo, Wt)`: `wo`
 * moves to `wt[0]` and `-wo` to `wt[1]`.
 *
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges `[w1, w2]`, `0 < w1 < w2 < 1`
 */
export function allpasslp2bs(wo: number, wt: readonly number[]): AllpassMapping {
  const fn = 'allpasslp2bs';
  frequency(fn, 'wo', wo, 0, 1);
  return realInterpolation(fn, [wo, 2 - wo], edgePair(fn, wt, 0, 1), 1);
}

/** Phases (units of π) of consecutive band edges: `±wo` in turn, from a pass or a stop band. */
function edgePhases(wo: number, count: number, band: MappingBand): number[] {
  const first = band === 'pass' ? 0 : 1;
  return Array.from({ length: count }, (_, i) => {
    const k = i + first;
    return k % 2 === 0 ? k + wo : k + 1 - wo;
  });
}

/**
 * Real lowpass to multiband mapping, matching MATLAB `allpasslp2mb(Wo, Wt, Pass)`. The order is the
 * number of band edges.
 *
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges in increasing order, each in `(0, 1)`
 * @param pass - Band at zero frequency: `'pass'` (default) or `'stop'`
 */
export function allpasslp2mb(
  wo: number,
  wt: readonly number[],
  pass: MappingBand = 'pass'
): AllpassMapping {
  const fn = 'allpasslp2mb';
  frequency(fn, 'wo', wo, 0, 1);
  const band = oneOf(fn, 'pass', pass, ['pass', 'stop']);
  const w = frequencies(fn, 'wt', wt, 0, 1);
  if (w.length === 0) throw new RangeError(`${fn}: wt must not be empty`);
  return realInterpolation(fn, edgePhases(wo, w.length, band), w, band === 'pass' ? 1 : -1);
}

/**
 * Real lowpass to multipoint mapping, matching MATLAB `allpasslp2xn(Wo, Wt)`: the feature at
 * `wo[i]` moves to `wt[i]`. The order is the number of points, which is also the number of replicas
 * of the prototype around the unit circle.
 *
 * @param wo - Frequencies of the prototype, each in `[-1, 1]`
 * @param wt - Target frequencies in increasing order, each in `(0, 1)`
 * @param pass - What lies at zero frequency: the prototype at zero (`'pass'`) or at the Nyquist
 *   frequency (`'stop'`). By default `'pass'` if a mapping exists, else `'stop'`.
 * @throws RangeError if no mapping of this order moves the points in this order
 * @example
 * allpasslp2xn([-0.5, 0.5], [0.25, 0.75]); // the bandpass mapping
 */
export function allpasslp2xn(
  wo: readonly number[],
  wt: readonly number[],
  pass?: MappingBand
): AllpassMapping {
  const fn = 'allpasslp2xn';
  const from = frequencies(fn, 'wo', wo, -1, 1, false);
  const to = frequencies(fn, 'wt', wt, 0, 1);
  if (to.length === 0 || from.length !== to.length) {
    throw new RangeError(`${fn}: wo and wt must have the same number of points, at least one`);
  }
  const bands: readonly MappingBand[] =
    pass === undefined ? ['pass', 'stop'] : [oneOf(fn, 'pass', pass, ['pass', 'stop'])];
  for (const band of bands) {
    const start = band === 'pass' ? 0 : 1;
    const phase = unwrapFrom(from, start);
    if (phase[phase.length - 1] < start + to.length) {
      return realInterpolation(fn, phase, to, band === 'pass' ? 1 : -1);
    }
  }
  throw new RangeError(`${fn}: no allpass mapping of order ${to.length} moves wo to wt`);
}

/**
 * Real frequency shift (second order), matching MATLAB `allpassshift(Wo, Wt)`: the feature at `wo`
 * moves to `wt`, and the zero frequency of the prototype moves to a band centre.
 *
 * `A(z) = -(1 - α z^-1) / (z^-2 - α z^-1)` with `α = cos(π (wo - 2 wt) / 2) / cos(π wo / 2)`.
 *
 * @param wo - Frequency of the prototype, in `[0, 1)`
 * @param wt - Target frequency, in `(wo, 1)`; a real shift moves a feature upwards only
 */
export function allpassshift(wo: number, wt: number): AllpassMapping {
  const fn = 'allpassshift';
  frequency(fn, 'wt', wt, 0, 1);
  frequency(fn, 'wo', wo, 0, 1, true);
  if (!(wt > wo)) throw new RangeError(`${fn}: wt must be greater than wo (got ${wo} and ${wt})`);
  const alpha = Math.cos(HALF_PI * (wo - 2 * wt)) / Math.cos(HALF_PI * wo);
  return { num: [-1, alpha, 0], den: [0, -alpha, 1] };
}

/**
 * Upsampling of the prototype by the integer `n`, matching MATLAB `allpassrateup(N)`:
 * `A(z) = z^n`, so the response is repeated `n` times around the unit circle.
 *
 * @param n - Upsampling factor, a positive integer
 */
export function allpassrateup(n: number): AllpassMapping {
  integerInRange('allpassrateup', 'n', n, 1, 1 << 20);
  const zeros = new Array<number>(n).fill(0);
  return { num: [1, ...zeros], den: [...zeros, 1] };
}

/**
 * Real lowpass to complex bandpass mapping (first order), matching MATLAB `allpasslp2bpc(Wo, Wt)`:
 * `-wo` moves to `wt[0]` and `wo` to `wt[1]`.
 *
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges `[w1, w2]` in `[-1, 1]`, `w1 < w2`
 */
export function allpasslp2bpc(wo: number, wt: readonly number[]): AllpassMapping<Complex> {
  const fn = 'allpasslp2bpc';
  frequency(fn, 'wo', wo, 0, 1);
  return complexInterpolation(fn, [-wo, wo], edgePair(fn, wt, -1, 1));
}

/**
 * Real lowpass to complex bandstop mapping (first order), matching MATLAB `allpasslp2bsc(Wo, Wt)`:
 * `wo` moves to `wt[0]` and `-wo` to `wt[1]`.
 *
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges `[w1, w2]` in `[-1, 1]`, `w1 < w2`
 */
export function allpasslp2bsc(wo: number, wt: readonly number[]): AllpassMapping<Complex> {
  const fn = 'allpasslp2bsc';
  frequency(fn, 'wo', wo, 0, 1);
  return complexInterpolation(fn, [wo, 2 - wo], edgePair(fn, wt, -1, 1));
}

/**
 * Real lowpass to complex multiband mapping, matching MATLAB `allpasslp2mbc(Wo, Wt)`. The pass bands
 * are `[wt[0], wt[1]]`, `[wt[2], wt[3]]`, ...; the order is their number.
 *
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - An even number of band edges in increasing order, each in `[-1, 1]`
 */
export function allpasslp2mbc(wo: number, wt: readonly number[]): AllpassMapping<Complex> {
  const fn = 'allpasslp2mbc';
  frequency(fn, 'wo', wo, 0, 1);
  const w = frequencies(fn, 'wt', wt, -1, 1);
  if (w.length === 0 || w.length % 2 !== 0 || w[w.length - 1] - w[0] >= 2) {
    throw new RangeError(`${fn}: wt must hold an even number of edges that span less than 2`);
  }
  const phase = w.map((_, i) => (i % 2 === 0 ? i - wo : i - 1 + wo));
  return complexInterpolation(fn, phase, w);
}

/**
 * Complex multipoint mapping, matching MATLAB `allpasslp2xc(Wo, Wt)`: the feature at `wo[i]` moves
 * to `wt[i]`. The order is half the number of points, because a complex mapping of order `M` can be
 * set at `2 M` frequencies.
 *
 * @param wo - Frequencies of the prototype, each in `[-1, 1]`
 * @param wt - An even number of target frequencies in increasing order, each in `[-1, 1]`
 * @throws RangeError if no mapping of this order moves the points in this order
 * @example
 * allpasslp2xc([-0.5, 0.5], [-0.25, 0.25]);
 */
export function allpasslp2xc(
  wo: readonly number[],
  wt: readonly number[]
): AllpassMapping<Complex> {
  const fn = 'allpasslp2xc';
  const from = frequencies(fn, 'wo', wo, -1, 1, false);
  const to = frequencies(fn, 'wt', wt, -1, 1);
  if (to.length === 0 || to.length % 2 !== 0 || from.length !== to.length) {
    throw new RangeError(`${fn}: wo and wt must have the same even number of points`);
  }
  if (to[to.length - 1] - to[0] >= 2) throw new RangeError(`${fn}: wt must span less than 2`);
  const phase = [from[0], ...unwrapFrom(from.slice(1), from[0])];
  if (!(phase[phase.length - 1] < from[0] + to.length)) {
    throw new RangeError(`${fn}: no allpass mapping of order ${to.length / 2} moves wo to wt`);
  }
  return complexInterpolation(fn, phase, to);
}

/**
 * Complex bandpass to complex bandpass mapping (first order), matching MATLAB
 * `allpassbpc2bpc(Wo, Wt)`: `wo[i]` moves to `wt[i]`.
 *
 * @param wo - Two frequencies of the prototype in `[-1, 1]`, in increasing order
 * @param wt - Two target frequencies in `[-1, 1]`, in increasing order
 */
export function allpassbpc2bpc(
  wo: readonly number[],
  wt: readonly number[]
): AllpassMapping<Complex> {
  const fn = 'allpassbpc2bpc';
  const from = frequencies(fn, 'wo', wo, -1, 1);
  if (from.length !== 2 || from[1] - from[0] >= 2) {
    throw new RangeError(`${fn}: wo must be a pair of band edges that span less than 2`);
  }
  return complexInterpolation(fn, from, edgePair(fn, wt, -1, 1));
}

/**
 * Complex frequency shift, matching MATLAB `allpassshiftc(Wo, Wt)`: the whole response turns by
 * `wt - wo`. `allpassshiftc(0, 0.5)` is the shift of a Hilbert transformer and
 * `allpassshiftc(0, -0.5)` its inverse.
 *
 * @param wo - Frequency of the prototype, in `[-1, 1]`
 * @param wt - Target frequency, in `[-1, 1]`
 */
export function allpassshiftc(wo: number, wt: number): AllpassMapping<Complex> {
  const fn = 'allpassshiftc';
  frequency(fn, 'wo', wo, -1, 1, true);
  frequency(fn, 'wt', wt, -1, 1, true);
  return {
    num: [Complex.fromPolar(1, Math.PI * (wo - wt)), new Complex(0, 0)],
    den: [new Complex(0, 0), new Complex(1, 0)],
  };
}
