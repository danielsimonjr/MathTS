/**
 * Lowpass filters with given ripples (`firceqrip`), interpolated FIR filters (`ifir`), and spectral
 * inversions of linear-phase filters (`firlp2lp`, `firlp2hp`).
 *
 * @packageDocumentation
 */
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { solveDenseLinear } from '../../numeric/splines-and-interpolation/helpers.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  oneOf,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { exactSinc } from '../wavelets/bandlimited-wavelets.js';
import { minimaxAmplitude, refinedMaxima } from './amplitude-minimax.js';
import { firgr } from './firgr.js';
import { firminphase } from './minimum-phase-factor.js';
import { monotoneRoot } from './root-bracket.js';

/** Options for {@link firceqrip}. */
export interface FirceqripOptions {
  /**
   * What the frequency marks: `'cutoff'` (default, amplitude 1/2), `'passedge'` (end of the passband)
   * or `'stopedge'` (start of the stopband).
   */
  edge?: 'cutoff' | 'passedge' | 'stopedge';
  /** How fast the stopband ripple falls, in dB per unit of the normalized frequency (default 0). */
  slope?: number;
  /**
   * Passband `sinc(c f)^-p`, which compensates the droop of a CIC filter; `[c, p]`, with
   * `sinc(x) = sin(πx) / (πx)`. The passband ripple then is relative to this amplitude.
   */
  invsinc?: readonly [number, number];
  /** Highpass filter; the order must be even (default `false`). */
  high?: boolean;
  /** Minimum-phase filter with these ripples (default `false`). */
  minphase?: boolean;
}

/**
 * Lowpass FIR filter with the given passband and stopband ripples, matching MATLAB
 * `firceqrip(n, fo, [dp, ds])`. The ripples and one frequency are fixed; the width of the transition
 * follows from the order.
 *
 * All maxima of the error reach the ripples (at most one, at an end of the frequency axis, stays
 * below), so the filter has the narrowest transition. The method interpolates the amplitude at
 * its extrema and moves these until they stay (Selesnick and Burrus 1996).
 *
 * @param n - Filter order
 * @param fo - Frequency as a fraction of the Nyquist frequency, see `edge`
 * @param del - Ripples `[passband, stopband]`
 * @param opts - {@link FirceqripOptions}
 * @throws NumericError if the ripples cannot be met at that frequency
 */
export function firceqrip(
  n: number,
  fo: number,
  del: SignalInput,
  opts?: FirceqripOptions
): number[] {
  const fn = 'firceqrip';
  const o = checkOptions(fn, opts, ['edge', 'slope', 'invsinc', 'high', 'minphase']);
  integerInRange(fn, 'n', n, 3, 500);
  if (typeof fo !== 'number' || !(fo > 0 && fo < 1)) {
    throw new RangeError(`${fn}: fo must be between 0 and 1 (got ${String(fo)})`);
  }
  const ripples = finiteSignal(fn, del, 'del', 2);
  if (ripples.length !== 2 || ripples.some((d) => !(d > 0 && d < 0.5))) {
    throw new RangeError(`${fn}: del must hold two ripples between 0 and 0.5`);
  }
  const edge = oneOf(fn, 'edge', o.edge ?? 'cutoff', ['cutoff', 'passedge', 'stopedge']);
  const slope = o.slope ?? 0;
  if (typeof slope !== 'number' || !(slope >= 0) || !(slope < 1000)) {
    throw new RangeError(`${fn}: slope must be a non-negative number (got ${String(slope)})`);
  }
  const high = o.high ?? false;
  const minphase = o.minphase ?? false;
  const droop = o.invsinc === undefined ? undefined : finiteSignal(fn, o.invsinc, 'invsinc', 2);
  if (droop !== undefined && (droop.length !== 2 || !(droop[0] * fo > -1 && droop[0] * fo < 1))) {
    throw new RangeError(`${fn}: invsinc must be [c, p] with sinc(c f) > 0 in the passband`);
  }
  if (high && (n % 2 !== 0 || droop !== undefined)) {
    throw new RangeError(`${fn}: a highpass filter needs an even order and has no invsinc`);
  }
  const passband = (f: number): number =>
    droop === undefined ? 1 : exactSinc(droop[0] * f) ** -droop[1];
  const at = high ? 1 - fo : fo;
  let h: number[];
  if (minphase) {
    if (droop !== undefined) throw new RangeError(`${fn}: minphase and invsinc exclude each other`);
    // The amplitude of the order 2n runs between 0 and ds² in the stopband and between (1 - dp)² and
    // (1 + dp)² in the passband. Shifted and scaled, it is that of the usual problem.
    const [p, s] = ripples;
    const shift = (s * s) / 2;
    const middle = 1 + p * p - shift;
    const level = { cutoff: 0.25, passedge: (1 - p) ** 2, stopedge: s * s }[edge];
    const g = ceqrip(
      fn,
      2 * n,
      at,
      (2 * p) / middle,
      shift / middle,
      (level - shift) / middle,
      edge,
      2 * slope,
      passband
    );
    g.forEach((v, i) => (g[i] = v * middle));
    g[n] += shift;
    h = firminphase(g);
  } else {
    const level = { cutoff: 0.5, passedge: (1 - ripples[0]) * passband(at), stopedge: ripples[1] }[
      edge
    ];
    h = ceqrip(fn, n, at, ripples[0], ripples[1], level, edge, slope, passband);
  }
  if (!high) return h;
  const centre = minphase ? 0 : n / 2;
  return h.map((v, i) => ((i - centre) % 2 === 0 ? v : -v));
}

/** The design of {@link firceqrip}; `level` is the amplitude at `fo`. */
function ceqrip(
  fn: string,
  n: number,
  fo: number,
  dp: number,
  ds: number,
  level: number,
  edge: 'cutoff' | 'passedge' | 'stopedge',
  slope: number,
  passband: (f: number) => number
): number[] {
  // Kaiser's estimate of the transition
  const width = Math.min(0.9, Math.max(0.5 / n, (-10 * Math.log10(dp * ds) - 13) / (7.3 * n)));
  const stop = (f: number): number => ds * 10 ** ((-slope * Math.max(0, f - fo)) / 20);
  const solve = (fp: number, fs: number): { h: number[]; error: number } => {
    const s = minimaxAmplitude(fn, {
      order: n,
      bands: [
        { from: 0, to: fp, desired: passband, weight: (f) => 1 / (dp * Math.abs(passband(f))) },
        { from: fs, to: 1, desired: () => 0, weight: (f) => 1 / stop(f) },
      ],
    });
    return { h: s.h, error: Math.log(s.ripples[0]) };
  };
  const impossible = (): NumericError =>
    new NumericError(
      `${fn}: no filter of the order ${n} has these ripples and this ${edge === 'cutoff' ? 'cutoff' : 'edge'} frequency`
    );
  // One edge given: the ripple falls with the width of the transition.
  const stopEdge = (fp: number, guess: number, tolerance: number): number => {
    const range = [fp + 1e-3 * (1 - fp), 1 - 1e-6] as const;
    const fs = monotoneRoot((f) => solve(fp, f).error, range, guess, width / 4, tolerance);
    if (fs === undefined) throw impossible();
    return fs;
  };
  if (edge === 'passedge') return solve(fo, stopEdge(fo, fo + width, 1e-10)).h;
  if (edge === 'stopedge') {
    const range = [1e-6, fo * 0.999] as const;
    const fp = monotoneRoot((f) => solve(f, fo).error, range, fo - width, width / 4, 1e-10);
    if (fp === undefined) throw impossible();
    return solve(fp, fo).h;
  }

  const needed = n % 2 === 0 ? n / 2 : (n - 1) / 2;
  const [fp, fs] = [Math.max(1e-3, fo - width / 2), Math.min(0.999, fo + width / 2)];
  const guess = Math.round((needed * fp) / (fp + 1 - fs));
  // The count of ripples does not change during the exchange, so try its neighbours too.
  for (const inPass of [guess, guess + 1, guess - 1]) {
    if (inPass < 1 || inPass > needed - 1) continue;
    const h = exchange(fn, n, fo, dp, ds, level, slope, passband, inPass, [fp, fs]);
    if (h !== undefined) return h;
  }
  // Else move both edges until the amplitude at fo is right.
  let last = fs;
  const at = (h: readonly number[]): number =>
    h.reduce((s, v, k) => s + v * Math.cos(Math.PI * (k - n / 2) * fo), 0);
  const design = (p: number): number[] => {
    last = stopEdge(p, Math.max(p + width / 2, last), 1e-10);
    return solve(p, last).h;
  };
  const left = monotoneRoot((p) => at(design(p)) - level, [1e-6, fo], fp, width / 4, 1e-9);
  if (left === undefined) throw impossible();
  return design(left);
}

/** The exchange iteration that starts with `inPass` extrema in the passband. */
function exchange(
  fn: string,
  n: number,
  fo: number,
  dp: number,
  ds: number,
  level: number,
  slope: number,
  passband: (f: number) => number,
  inPass: number,
  transition: readonly [number, number]
): number[] | undefined {
  const even = n % 2 === 0;
  const terms = even ? n / 2 + 1 : (n + 1) / 2;
  const basis = (k: number, f: number): number => Math.cos(Math.PI * (even ? k : k + 0.5) * f);
  const stop = (f: number): number => ds * 10 ** ((-slope * Math.max(0, f - fo)) / 20);
  const pass = (f: number): number => dp * Math.abs(passband(f));

  let c = new Array<number>(terms).fill(0);
  const amplitude = (f: number): number => c.reduce((s, v, k) => s + v * basis(k, f), 0);

  // Extrema of the error, first guess: equidistant, with the space of the transition left out.
  type Extremum = { f: number; value: number };
  const target = (f: number, sign: number): Extremum =>
    f < fo ? { f, value: passband(f) * (1 + sign * dp) } : { f, value: sign * stop(f) };
  const needed = terms - 1;
  const inStop = needed - inPass;
  let points: Extremum[] = [];
  const [fp, fs] = [
    Math.min(fo * 0.999, transition[0]),
    Math.max(fo + (1 - fo) / 1000, transition[1]),
  ];
  for (let i = 0; i < inPass; i++) {
    const f = inPass === 1 ? fp / 2 : (fp * i) / (inPass - 1);
    points.push(target(f, (inPass - 1 - i) % 2 === 0 ? 1 : -1));
  }
  const last = Math.max((fs + 1) / 2, even ? 1 : 1 - 0.5 / needed);
  for (let i = 0; i < inStop; i++) {
    const f = inStop === 1 ? fs : fs + ((last - fs) * i) / (inStop - 1);
    points.push(target(f, i % 2 === 0 ? -1 : 1));
  }

  const step = 1 / (16 * terms);
  for (let round = 0; round < 60; round++) {
    const matrix = [{ f: fo, value: level }, ...points];
    if (matrix.some((p, i) => i > 1 && p.f - matrix[i - 1].f < 1e-9)) return undefined;
    c = solveDenseLinear(
      matrix.map((p) => Array.from({ length: terms }, (_, k) => basis(k, p.f))),
      matrix.map((p) => p.value),
      fn
    );
    // Extrema of the error relative to the ripple: maxima of both signs, apart from the transition.
    const found: { f: number; sign: number; size: number }[] = [];
    const scan = (from: number, to: number, error: (f: number) => number): void => {
      for (const sign of [1, -1]) {
        const g = (f: number): number => sign * error(f);
        for (const f of refinedMaxima(g, from, to, step))
          if (g(f) > 0) found.push({ f, sign, size: g(f) });
      }
    };
    const inner = (f: number): number => (amplitude(f) - passband(f)) / pass(f);
    const outer = (f: number): number => amplitude(f) / stop(f);
    // The transition ends where the amplitude first crosses the desired value on either side.
    let [left, right] = [fo, fo];
    while (left > 0 && amplitude(left) < passband(left)) left -= step;
    while (right < 1 && amplitude(right) > 0) right += step;
    scan(0, Math.max(0, left), inner);
    scan(Math.min(1, right), 1, outer);
    const ends = [{ f: 0, value: inner(0) }, ...(even ? [{ f: 1, value: outer(1) }] : [])].filter(
      ({ f, value }) => {
        const near = f === 0 ? inner(step / 4) : outer(1 - step / 4);
        return value > 0 ? value > near : value < near;
      }
    );
    for (const { f, value } of ends)
      found.push({ f, sign: Math.sign(value), size: Math.abs(value) });
    found.sort((p, q) => p.f - q.f);
    let list = found;
    if (list.length === needed + 1) {
      const [first, last] = [list[0], list[list.length - 1]];
      const drop = [first, last]
        .filter((p) => p.f === 0 || p.f === 1)
        .sort((p, q) => p.size - q.size)[0];
      list =
        drop === undefined
          ? list.sort((p, q) => q.size - p.size).slice(0, needed)
          : list.filter((p) => p !== drop);
    }
    if (list.length !== needed) break;
    const next = list.map((p) => target(p.f, p.sign));
    const error = Math.max(...list.map((p) => Math.abs(p.size - 1)));
    points = next;
    if (error < 1e-12) {
      const h = new Array<number>(n + 1).fill(0);
      c.forEach((v, k) => {
        if (even && k === 0) h[n / 2] = v;
        else {
          const d = even ? k : k + 0.5;
          h[n / 2 - d] = v / 2;
          h[n / 2 + d] = v / 2;
        }
      });
      return h;
    }
  }
  return undefined;
}

/** Filters of {@link ifir}. */
export interface InterpolatedFir {
  /** Periodic filter: only every `l`-th tap is not 0. */
  h: number[];
  /** Image-suppressor filter. */
  g: number[];
}

/**
 * Interpolated FIR filter, matching MATLAB `[h, g] = ifir(l, type, f, dev)`: a cascade of two
 * filters that needs far fewer multiplications than one filter with the same narrow transition.
 *
 * A filter with a transition `l` times as wide is stretched by the factor `l`, and a second filter
 * removes the images that the stretching creates.
 *
 * @param l - Stretching factor, at least 2
 * @param type - `'low'` or `'high'`
 * @param f - Passband and stopband edges in increasing order, as fractions of the Nyquist frequency
 * @param dev - Largest ripples of the passband and of the stopband, in that order for both types
 * @throws RangeError if `l` is too large for the edges
 */
export function ifir(
  l: number,
  type: 'low' | 'high',
  f: SignalInput,
  dev: SignalInput
): InterpolatedFir {
  const fn = 'ifir';
  integerInRange(fn, 'l', l, 2, 100);
  const high = oneOf(fn, 'type', type, ['low', 'high']) === 'high';
  const edges = finiteSignal(fn, f, 'f', 2);
  const ripples = finiteSignal(fn, dev, 'dev', 2);
  if (edges.length !== 2 || !(0 < edges[0] && edges[0] < edges[1] && edges[1] < 1)) {
    throw new RangeError(`${fn}: f must hold two edges with 0 < f1 < f2 < 1`);
  }
  if (ripples.length !== 2 || ripples.some((d) => !(d > 0 && d < 1))) {
    throw new RangeError(`${fn}: dev must hold two ripples between 0 and 1`);
  }
  // Design the lowpass filter; a shift by the Nyquist frequency makes the highpass filter of it.
  const [fp, fs] = high ? [1 - edges[1], 1 - edges[0]] : edges;
  if (!(l * fs < 1)) {
    throw new RangeError(`${fn}: l must be less than ${1 / fs} for these edges`);
  }
  // (1 + d)² = 1 + dp, and an image with the gain 1 + d still meets the stopband ripple.
  const d = Math.sqrt(1 + ripples[0]) - 1;
  const s = ripples[1] / (1 + d);
  const model = firgr('minorder', [0, l * fp, l * fs, 1], [1, 1, 0, 0], [d, s]).h;
  const bands = [0, fp];
  for (let k = 1; 2 * k <= l; k++) bands.push((2 * k) / l - fs, Math.min(1, (2 * k) / l + fs));
  const count = bands.length / 2;
  // A shifted filter keeps its symmetry only with an even order.
  let g = firgr(
    high ? 'mineven' : 'minorder',
    bands,
    bands.map((_, i) => (i < 2 ? 1 : 0)),
    Array.from({ length: count }, (_, i) => (i === 0 ? d : s))
  ).h;
  let h = new Array<number>((model.length - 1) * l + 1).fill(0);
  model.forEach((v, i) => (h[i * l] = v));
  if (high) {
    h = h.map((v, i) => (i % 2 === 0 ? v : -v));
    g = g.map((v, i) => ((i - (g.length >> 1)) % 2 === 0 ? v : -v));
  }
  return { h, g };
}

/** Taps of a filter with an even order and even symmetry. */
function typeOne(fn: string, b: SignalInput): number[] {
  const h = finiteSignal(fn, b, 'b');
  const size = Math.max(...h.map(Math.abs));
  const symmetric = h.every((v, i) => Math.abs(v - h[h.length - 1 - i]) <= 1e-10 * size);
  if (h.length % 2 !== 1 || !symmetric) {
    throw new RangeError(`${fn}: b must be a symmetric filter of even order`);
  }
  return h;
}

/** `1 - A(f)` of a filter with the amplitude `A(f)`. */
const complement = (h: readonly number[]): number[] =>
  h.map((v, i) => (i === h.length >> 1 ? 1 - v : -v));

/** `A(1 - f)` of a filter with the amplitude `A(f)`. */
const mirror = (h: readonly number[]): number[] =>
  h.map((v, i) => ((i - (h.length >> 1)) % 2 === 0 ? v : -v));

/**
 * Lowpass filter with the amplitude `1 - A(1 - f)` of a lowpass filter with the amplitude `A(f)`,
 * matching MATLAB `firlp2lp(b)`: a narrow passband becomes a wide one, and the ripples change
 * places.
 *
 * @param b - Symmetric coefficients of even order
 */
export function firlp2lp(b: SignalInput): number[] {
  return complement(mirror(typeOne('firlp2lp', b)));
}

/**
 * Highpass filter from a lowpass filter with the amplitude `A(f)`, matching MATLAB `firlp2hp(b,
 * type)`.
 *
 * @param b - Symmetric coefficients of even order
 * @param type - `'narrow'` (default) for `A(1 - f)`, `'wide'` for `1 - A(f)`
 */
export function firlp2hp(b: SignalInput, type: 'narrow' | 'wide' = 'narrow'): number[] {
  const h = typeOne('firlp2hp', b);
  const wide = oneOf('firlp2hp', 'type', type, ['narrow', 'wide']) === 'wide';
  return wide ? complement(h) : mirror(h);
}
