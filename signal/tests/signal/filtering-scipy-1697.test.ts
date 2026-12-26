/**
 * Differential tests of the SciPy rows of #1697 (filtering API and filter design, part 2).
 *
 * Expected values: SciPy 1.18.1 with NumPy 2.5.5, written by
 * functions/tests/fixtures/signal-filters-1697/signal-filters-1697-ref.py and pinned in
 * signal-filters-1697-ref.json. Documented departures from SciPy have their own tests.
 */
import { describe, it, expect } from 'vitest';
import {
  bandStopObj,
  bilinearZpk,
  checkCOLA,
  checkNOLA,
  convolve,
  correlate,
  correlate2d,
  correlationLags,
  ctffilt,
  findfreqs,
  firwin2d,
  freqs,
  freqsZpk,
  freqz_sos,
  freqzZpk,
  gammatone,
  hilbert2,
  iircomb,
  invres,
  invresz,
  kaiserAtten,
  kaiserBeta,
  lfilter,
  lfiltic,
  lp2bpZpk,
  lp2bsZpk,
  lp2hpZpk,
  lp2lpZpk,
  maxLenSeq,
  minimumPhase,
  normalizeTransferFunction,
  oaconvolve,
  orderFilter,
  sepfir2d,
  sos2ctf,
  sos2zpk,
  sosfiltZi,
  sosfreqz,
  uniqueRoots,
  whittakerHenderson,
  type BandStopFamily,
  type Correlate2dBoundary,
  type OverlapWindow,
  type RootReduction,
} from '../../src/index.js';
import {
  expectClose,
  expectRangeError,
  expectRootSet,
  expectTypeError,
  expectZpk,
  readReference,
  type Ba,
  type Cx,
  type Resp,
  type Zpk,
} from './oracle-1697.js';

type Mode = 'full' | 'same' | 'valid';
interface PartialFractionCase {
  r: Cx[];
  p: Cx[];
  k: number[];
  b: Cx[];
  a: Cx[];
}
interface Smoothed {
  x: number[];
  lamb: number;
  /** Optimum in 40-digit arithmetic, for the automatic penalty. */
  exact: number;
}

interface ScipyRef {
  proto: Zpk;
  lp2lp_zpk: Zpk;
  lp2hp_zpk: Zpk;
  lp2bp_zpk: Zpk;
  lp2bs_zpk: Zpk;
  bilinear_zpk: Zpk;
  findfreqs_ba: number[];
  findfreqs_zp: number[];
  findfreqs_const: number[];
  freqs_zpk_auto: Resp;
  freqs_zpk_w: Resp;
  digital: Zpk;
  freqz_zpk: Resp;
  freqz_zpk_whole: Resp;
  freqz_zpk_w: Resp;
  sos: number[][];
  sosfilt_zi: number[][];
  sosfreqz: Resp;
  sos2zpk: Zpk;
  sos_odd: number[][];
  sos2zpk_odd: Zpk;
  butter3: Ba;
  lfiltic: number[];
  lfiltic_fir: number[];
  invres: Record<string, PartialFractionCase>;
  invresz: Record<string, PartialFractionCase>;
  unique_roots: { p: Cx[]; tol: number; rtype: RootReduction; u: Cx[]; m: number[] }[];
  normalize: Ba;
  normalize_2d: { b: number[][]; a: number[] };
  x2d: number[][];
  y2d: number[][];
  correlate2d: {
    mode: Mode;
    boundary: Correlate2dBoundary;
    fillvalue: number;
    out: number[][];
  }[];
  correlate2d_swapped: number[][];
  correlate2d_small: number[][];
  correlation_lags: { n1: number; n2: number; mode: Mode; out: number[] }[];
  sepfir2d: { hrow: number[]; hcol: number[]; out: number[][] };
  order_filter: {
    domain: number[][];
    out: Record<string, number[][]>;
    d1: number[];
    d3: number[][][];
    x3: number[][][];
  };
  hilbert2: Record<'default' | 'n4x7' | 'n8' | 'axes', Cx[][]>;
  oaconvolve: { long: number[]; short: number[]; x2d: number[][] } & Record<Mode, number[]>;
  kaiser_atten: [number, number, number][];
  kaiser_beta: [number, number][];
  check: {
    window: OverlapWindow;
    nperseg: number;
    noverlap: number;
    cola: boolean;
    nola: boolean;
  }[];
  max_len_seq: {
    nbits: number;
    length?: number;
    state?: number[];
    taps?: number[];
    seq: number[];
    final: number[];
  }[];
  iircomb: ({
    w0: number;
    Q: number;
    ftype: 'notch' | 'peak';
    fs: number;
    passZero: boolean;
  } & Ba)[];
  gammatone: Record<'iir' | 'fir' | 'fir_default', Ba>;
  band_stop_obj: {
    wp: number;
    ind: 0 | 1;
    passb: number[];
    stopb: number[];
    type: BandStopFamily;
    out: number;
  }[];
  firwin_2d: Record<'separable' | 'fs' | 'circular' | 'circular_rect', number[][]>;
  minimum_phase: Record<
    | 'h'
    | 'h_remez'
    | 'h_even'
    | 'default'
    | 'full'
    | 'even_nfft'
    | 'odd_nfft'
    | 'hilbert'
    | 'h_smooth'
    | 'hilbert_smooth',
    number[]
  >;
  whittaker: { y: number[]; weights: number[]; short: number[] } & Record<
    | 'fixed'
    | 'order1'
    | 'order3'
    | 'weighted'
    | 'zero'
    | 'limit'
    | 'reml'
    | 'reml3'
    | 'reml_weights'
    | 'reml_positive',
    Smoothed
  >;
}

const ref = readReference<ScipyRef>('scipy');
const { z, p, k } = ref.proto;

describe('zero-pole-gain transforms (rows 4, 39-42)', () => {
  it('match lp2lp_zpk, lp2hp_zpk, lp2bp_zpk, lp2bs_zpk and bilinear_zpk', () => {
    expectZpk(lp2lpZpk(z, p, k, 2.5), ref.lp2lp_zpk);
    expectZpk(lp2hpZpk(z, p, k, 2.5), ref.lp2hp_zpk);
    expectZpk(lp2bpZpk(z, p, k, 2.5, 0.7), ref.lp2bp_zpk);
    expectZpk(lp2bsZpk(z, p, k, 2.5, 0.7), ref.lp2bs_zpk);
    expectZpk(bilinearZpk(z, p, k, 3), ref.bilinear_zpk);
  });

  it('reject improper systems and wrong input', () => {
    for (const fn of [lp2lpZpk, lp2hpZpk, lp2bpZpk, lp2bsZpk, bilinearZpk]) {
      expectRangeError(fn, [1, 2], [3], 1, 1, 1);
      expectRangeError(fn, [], [NaN], 1, 1, 1);
      expectRangeError(fn, [], [-1], 1, 0, 1);
      expectTypeError(fn, ['a'], [-1], 1, 1, 1);
      expectTypeError(fn, [], [-1], '1', 1, 1);
      expectTypeError(fn, [], [-1], 1, '1', 1);
    }
  });
});

describe('frequency grids and responses (rows 19, 21, 23, 55)', () => {
  it('findfreqs matches both kinds', () => {
    expectClose(findfreqs([1, 0], [1, 8, 25], 9), ref.findfreqs_ba);
    expectClose(findfreqs(z, p, 7, 'zp'), ref.findfreqs_zp);
    expectClose(findfreqs([2], [3], 5), ref.findfreqs_const);
    expect(findfreqs([1], [1, 1], 0)).toEqual([]);
    expectRangeError(findfreqs, [1], [1, 1], -1);
    expectRangeError(findfreqs, [1], [1, 1], 5, 'tf');
    expectTypeError(findfreqs, [1], [1, 1], '5');
  });

  it('freqsZpk matches freqs_zpk on an automatic and a given grid', () => {
    const auto = freqsZpk(z, p, k, 6);
    expectClose(auto.w, ref.freqs_zpk_auto.w);
    expectClose(auto.h, ref.freqs_zpk_auto.h);
    const given = freqsZpk(z, p, k, [0, 0.1, 2, 50]);
    expectClose(given.w, ref.freqs_zpk_w.w);
    expectClose(given.h, ref.freqs_zpk_w.h);
    expect(freqsZpk(z, p, k).w).toHaveLength(200);
    expect(freqs([1], [1, 1], 5).w).toHaveLength(5);
    expectTypeError(freqsZpk, z, p, 'k');
  });

  it('freqzZpk matches freqz_zpk', () => {
    const d = ref.digital;
    // The product over the roots differs from SciPy only by its rounding.
    for (const [got, want] of [
      [freqzZpk(d.z, d.p, d.k, 9), ref.freqz_zpk],
      [freqzZpk(d.z, d.p, d.k, 8, true, 100), ref.freqz_zpk_whole],
      [freqzZpk(d.z, d.p, d.k, [1, 12.5, 40], { fs: 100 }), ref.freqz_zpk_w],
    ] as const) {
      expectClose(got.w, want.w);
      expectClose(got.h, want.h);
    }
    expectRangeError(freqzZpk, [NaN], [0.5], 1);
  });

  it('sosfreqz matches and is the same function as freqz_sos', () => {
    const got = sosfreqz(ref.sos, 7, { fs: 10 });
    expectClose(got.w, ref.sosfreqz.w);
    expectClose(got.h, ref.sosfreqz.h);
    expect(sosfreqz).toBe(freqz_sos);
  });
});

describe('second-order sections and initial conditions (rows 38, 53, 54)', () => {
  it('sos2zpk matches, with two zeros and two poles per section', () => {
    // The roots of one section lose half of the digits next to a double root.
    expectZpk(sos2zpk(ref.sos), ref.sos2zpk, 1e-9);
    expectZpk(sos2zpk(ref.sos_odd), ref.sos2zpk_odd);
    expectRangeError(sos2zpk, [[1, 2, 3]]);
  });

  it('sosfiltZi matches and removes the transient of a step', () => {
    const zi = sosfiltZi(ref.sos);
    expectClose(zi, ref.sosfilt_zi, 1e-11);
    const { y } = ctffilt(sos2ctf(ref.sos), new Array<number>(20).fill(1), { zi });
    expectClose(y, new Array<number>(20).fill(y[0]), 1e-11);
  });

  it('lfiltic matches and continues a filtered signal', () => {
    const { b, a } = ref.butter3;
    expectClose(lfiltic(b, a, [0.5, -0.25, 1], [1, 2]), ref.lfiltic);
    expectClose(lfiltic([1, 2, 3], [2], [], [4, 5]), ref.lfiltic_fir);
    const x = [1, -2, 0.5, 3, 1, 0, -1, 2];
    const whole = lfilter(b, a, x);
    const past = { y: whole.slice(0, 4).reverse(), x: x.slice(0, 4).reverse() };
    const rest = lfilter(b, a, x.slice(4), { zi: lfiltic(b, a, past.y, past.x) });
    expectClose(Array.isArray(rest) ? rest : rest.y, whole.slice(4), 1e-11);
  });
});

describe('partial fractions and coefficients (rows 32, 33, 47, 56)', () => {
  const asComplex = (list: readonly (number | Cx)[]): Cx[] =>
    list.map((v) => (typeof v === 'number' ? { re: v, im: 0 } : { re: v.re, im: v.im }));

  it('invres and invresz match for simple, repeated, conjugate and complex poles', () => {
    for (const [fn, cases] of [
      [invres, ref.invres],
      [invresz, ref.invresz],
    ] as const) {
      for (const c of Object.values(cases)) {
        const got = fn(c.r, c.p, c.k);
        expectClose(asComplex(got.b), c.b);
        expectClose(asComplex(got.a), c.a);
      }
    }
    expect(invres([3, -1], [-1, -2])).toEqual({ b: [2, 5], a: [1, 3, 2] });
    expect(invresz([2, -1], [0.5, 0.25])).toEqual({ b: [1, 0], a: [1, -0.75, 0.125] });
    expectRangeError(invres, [1, 2], [1]);
    expectRangeError(invresz, [NaN], [1]);
    expectTypeError(invres, ['1'], [1]);
  });

  it('uniqueRoots matches for each reduction', () => {
    for (const c of ref.unique_roots) {
      const got = uniqueRoots(c.p, c.tol, c.rtype);
      expectClose(got.unique, c.u);
      expect(got.multiplicity).toEqual(c.m);
    }
    expect(uniqueRoots([])).toEqual({ unique: [], multiplicity: [] });
    expectRangeError(uniqueRoots, [1], -1);
    expectRangeError(uniqueRoots, [1], 1e-3, 'median');
    expectTypeError(uniqueRoots, [true]);
  });

  it('normalizeTransferFunction matches scipy.signal.normalize', () => {
    const one = normalizeTransferFunction([0, 0, 4, 2], [0, 2, 6, 1]);
    expectClose(one.b, ref.normalize.b);
    expectClose(one.a, ref.normalize.a);
    const two = normalizeTransferFunction(
      [
        [0, 1, 2],
        [0, 0, 5],
      ],
      [4, 2]
    );
    expectClose(two.b, ref.normalize_2d.b);
    expectClose(two.a, ref.normalize_2d.a);
    expectRangeError(normalizeTransferFunction, [1], [0, 0]);
    expectTypeError(normalizeTransferFunction, ['1'], [1]);
  });
});

describe('correlation and 2-D filters (rows 11, 12, 25, 48, 49, 51)', () => {
  it('correlate2d matches for each mode and boundary', () => {
    for (const c of ref.correlate2d) {
      expectClose(correlate2d(ref.x2d, ref.y2d, c), c.out);
      expectClose(correlate2d(ref.x2d, ref.y2d, c.mode, c.boundary, c.fillvalue), c.out);
    }
    expectClose(correlate2d(ref.y2d, ref.x2d, 'valid'), ref.correlate2d_swapped);
    expectClose(correlate2d(ref.y2d, ref.x2d, 'same', 'symm'), ref.correlate2d_small);
    expectRangeError(correlate2d, [[1, 2]], [[1], [2]], 'valid');
    expectRangeError(correlate2d, [[1]], [[1]], 'all');
    expectRangeError(correlate2d, [[1]], [[1]], 'full', 'mirror');
    expectRangeError(correlate2d, [1, 2], [[1]]);
    expectRangeError(correlate2d, [[]], [[1]]);
    expectTypeError(correlate2d, [['1']], [[1]]);
  });

  it('correlationLags matches and labels the output of correlate', () => {
    for (const c of ref.correlation_lags) {
      expect(correlationLags(c.n1, c.n2, c.mode)).toEqual(c.out);
    }
    const impulse = [0, 0, 0, 1, 0, 0];
    const corr = correlate(impulse, [1, 0, 0], 'full') as number[];
    expect(correlationLags(6, 3)[corr.indexOf(Math.max(...corr))]).toBe(3);
    expectRangeError(correlationLags, 0, 3);
    expectTypeError(correlationLags, '4', 3);
  });

  it('sepfir2d matches', () => {
    expectClose(sepfir2d(ref.x2d, ref.sepfir2d.hrow, ref.sepfir2d.hcol), ref.sepfir2d.out);
    expect(sepfir2d([[2]], [1, 1, 1], [1])).toEqual([[6]]);
    expectRangeError(sepfir2d, ref.x2d, [1, 1], [1]);
    expectTypeError(sepfir2d, ref.x2d, 'abc', [1]);
  });

  it('orderFilter matches in one, two and three dimensions', () => {
    const o = ref.order_filter;
    for (const [rank, out] of Object.entries(o.out)) {
      expectClose(orderFilter(ref.x2d, o.domain, Number(rank)), out);
    }
    expectClose(orderFilter(ref.x2d, o.domain, -1), o.out['5']);
    expectClose(orderFilter(ref.x2d[0], [1, 1, 1], 1), o.d1);
    const box = [[new Array(3).fill(1), new Array(3).fill(1), new Array(3).fill(1)]];
    expectClose(orderFilter(o.x3, box, 4), o.d3);
    expect(orderFilter([], [1], 0)).toEqual([]);
    expectRangeError(orderFilter, [1, 2], [1, 1], 0);
    expectRangeError(orderFilter, [1, 2], [1, 1, 1], 3);
    expectRangeError(orderFilter, [1, 2], [[1]], 0);
    expectTypeError(orderFilter, [1, 2], [1], '0');
  });

  it('hilbert2 matches', () => {
    expectClose(hilbert2(ref.x2d), ref.hilbert2.default);
    expectClose(hilbert2(ref.x2d, [4, 7]), ref.hilbert2.n4x7);
    expectClose(hilbert2(ref.x2d, 8), ref.hilbert2.n8);
    expectClose(hilbert2(ref.x2d, { N: [3, 9], axes: [1, 0] }), ref.hilbert2.axes);
    expectRangeError(hilbert2, ref.x2d, 0);
    expect(() => hilbert2(ref.x2d, 10001)).toThrow(RangeError);
    expectRangeError(hilbert2, ref.x2d, { axes: [1, -1] });
    expectRangeError(hilbert2, []);
    expectTypeError(hilbert2, [['a']]);
  });

  it('oaconvolve matches and equals direct convolution', () => {
    const { long, short } = ref.oaconvolve;
    for (const mode of ['full', 'same', 'valid'] as const) {
      expectClose(oaconvolve(long, short, mode), ref.oaconvolve[mode]);
      expectClose(oaconvolve(long, short, mode), convolve(long, short, mode));
    }
    expectClose(oaconvolve(ref.x2d, ref.y2d), ref.oaconvolve.x2d);
  });
});

describe('windows and sequences (rows 8, 9, 34, 35, 43)', () => {
  it('kaiserAtten and kaiserBeta match', () => {
    for (const [n, width, want] of ref.kaiser_atten) expectClose(kaiserAtten(n, width), want);
    for (const [a, want] of ref.kaiser_beta) {
      if (want === 0) expect(kaiserBeta(a)).toBe(0);
      else expectClose(kaiserBeta(a), want);
    }
    expect(kaiserAtten(211, 0.0375)).toBeCloseTo(64.48099630593983, 12);
    expect(kaiserBeta(65)).toBeCloseTo(6.20426, 12);
    expectTypeError(kaiserAtten, '3', 0.1);
    expectTypeError(kaiserBeta, null);
    expect(kaiserAtten(10, NaN)).toBeNaN();
    expect(kaiserAtten(NaN, 0.1)).toBeNaN();
    expect(kaiserBeta(NaN)).toBeNaN();
    expectRangeError(kaiserAtten, 10, Infinity);
  });

  it('checkCOLA and checkNOLA match', () => {
    for (const c of ref.check) {
      expect([c.window, checkCOLA(c.window, c.nperseg, c.noverlap)]).toEqual([c.window, c.cola]);
      expect([c.window, checkNOLA(c.window, c.nperseg, c.noverlap)]).toEqual([c.window, c.nola]);
    }
    expect(checkCOLA([1, 1, 1, 1], 4, 2)).toBe(true);
    expect(checkNOLA([0, 1, 1, 0], 4, 0)).toBe(false);
    for (const fn of [checkCOLA, checkNOLA]) {
      expectRangeError(fn, 'hann', 8, 8);
      expectRangeError(fn, 'hann', 8, -1);
      expectRangeError(fn, 'hann', 0, 0);
      expectRangeError(fn, [1, 1], 3, 1);
      expectRangeError(fn, [1, NaN], 2, 1);
      expectTypeError(fn, 'hann', '8', 4);
    }
  });

  it('maxLenSeq matches the sequence and the final state', () => {
    for (const c of ref.max_len_seq) {
      const got = maxLenSeq(c.nbits, { length: c.length, state: c.state, taps: c.taps });
      expect(got.seq).toEqual(c.seq);
      expect(got.state).toEqual(c.final);
    }
    // Every table entry must give a maximal sequence: 2^n - 1 states before a repeat.
    for (let bits = 2; bits <= 14; bits++) {
      const period = 2 ** bits - 1;
      const { seq, state } = maxLenSeq(bits);
      expect(state).toEqual(new Array(bits).fill(1));
      expect(seq.reduce((s, v) => s + v, 0)).toBe(2 ** (bits - 1));
      for (const q of [3, 7, 31, 127, 5, 11, 13, 17, 23, 43, 73, 89, 93]) {
        if (period % q !== 0 || q === 1) continue;
        const shift = period / q;
        expect(seq.every((v, i) => v === seq[(i + shift) % period])).toBe(false);
      }
    }
    const head = maxLenSeq(6, { length: 20 });
    const tail = maxLenSeq(6, { length: 43, state: head.state });
    expect([...head.seq, ...tail.seq]).toEqual(maxLenSeq(6).seq);
    expect(maxLenSeq(4, { length: 0 }).seq).toEqual([]);
    expectRangeError(maxLenSeq, 1);
    expectRangeError(maxLenSeq, 33);
    expectRangeError(maxLenSeq, 4, { state: [0, 0, 0, 0] });
    expectRangeError(maxLenSeq, 4, { state: [1, 0] });
    expectRangeError(maxLenSeq, 4, { taps: [5] });
    expectTypeError(maxLenSeq, '4');
    expectTypeError(maxLenSeq, 4, { state: ['1', 0, 0, 0] });
  });
});

describe('filter design (rows 3, 20, 24, 27, 46)', () => {
  it('iircomb matches for notch and peak, with and without a tooth at zero', () => {
    for (const c of ref.iircomb) {
      const got = iircomb(c.w0, c.Q, c.ftype, c.fs, { passZero: c.passZero });
      expectClose(got.b, c.b);
      expectClose(got.a, c.a);
      expect(iircomb(c.w0, c.Q, { ftype: c.ftype, fs: c.fs, passZero: c.passZero })).toEqual(got);
    }
    expectRangeError(iircomb, 30, 10, 'notch', 200);
    expectRangeError(iircomb, 100, 10, 'notch', 200);
    expectRangeError(iircomb, 20, 0, 'notch', 200);
    expectRangeError(iircomb, 20, 10, 'comb', 200);
    expectTypeError(iircomb, '20', 10);
  });

  it('gammatone matches both forms', () => {
    const iir = gammatone(440, 'iir', { fs: 16000 });
    expectClose(iir.b, ref.gammatone.iir.b, 1e-11);
    expectClose(iir.a, ref.gammatone.iir.a);
    const fir = gammatone(440, 'fir', { order: 3, numtaps: 12, fs: 8000 });
    expectClose(fir.b, ref.gammatone.fir.b);
    expect(fir.a).toEqual([1]);
    expectClose(gammatone(1000, 'fir', { fs: 2500 }).b, ref.gammatone.fir_default.b);
    expectRangeError(gammatone, 440, 'fir', { fs: 800 });
    expectRangeError(gammatone, 440, 'fir', { fs: 8000, order: 25 });
    expectRangeError(gammatone, 440, 'iir', { fs: 8000, order: 4 });
    expectRangeError(gammatone, 440, 'biquad', { fs: 8000 });
    expectTypeError(gammatone, '440', 'iir');
  });

  it('bandStopObj matches for each family', () => {
    for (const c of ref.band_stop_obj) {
      expectClose(bandStopObj(c.wp, c.ind, c.passb, c.stopb, 1, 40, c.type), c.out, 1e-12);
    }
    const args = [
      [1, 4],
      [1.8, 3],
    ];
    expectRangeError(bandStopObj, 1.1, 2, ...args, 1, 40, 'butter');
    expectRangeError(bandStopObj, 1.1, 0, ...args, 40, 1, 'butter');
    expectRangeError(bandStopObj, 1.1, 0, ...args, 1, 40, 'bessel');
    expectTypeError(bandStopObj, '1.1', 0, ...args, 1, 40, 'butter');
  });

  it('firwin2d matches', () => {
    const f = ref.firwin_2d;
    expectClose(firwin2d([5, 4], ['hamming', 'blackman'], { fc: 0.4 }), f.separable);
    expectClose(firwin2d([3, 5], [['kaiser', 5], 'hann'], { fc: 10, fs: 50 }), f.fs);
    expectClose(firwin2d([5, 5], 'hamming', { fc: 0.4, circular: true }), f.circular);
    expectClose(firwin2d([5, 3], 'hamming', { fc: 0.4, circular: true }), f.circular_rect);
    expectRangeError(firwin2d, [5, 5], 'hamming', { fc: 0.4 });
    expectRangeError(firwin2d, [5], ['hamming', 'hamming'], { fc: 0.4 });
    expectTypeError(firwin2d, [5, 5], ['hamming', 'hamming']);
  });

  it('firwin2d passes scale and passZero on, which SciPy ignores', () => {
    const sum = (h: number[][]): number => h.flat().reduce((s, v) => s + v, 0);
    const win = ['hamming', 'hamming'] as const;
    expect(sum(firwin2d([7, 7], win, { fc: 0.4 }))).toBeCloseTo(1, 12);
    expect(Math.abs(sum(firwin2d([7, 7], win, { fc: 0.4, scale: false })) - 1)).toBeGreaterThan(
      1e-4
    );
    // A highpass design has almost no gain at zero.
    expect(Math.abs(sum(firwin2d([31, 31], win, { fc: 0.4, passZero: false })))).toBeLessThan(1e-4);
  });

  it('minimumPhase matches both methods', () => {
    const m = ref.minimum_phase;
    // The cepstrum takes a logarithm of a magnitude with zeros on the circle; 1e-9 is the
    // tolerance for an iterative or transform method.
    expectClose(minimumPhase(m.h), m.default, 1e-9);
    expectClose(minimumPhase(m.h, { half: false }), m.full, 1e-9);
    expectClose(minimumPhase(m.h_even, { nFft: 512 }), m.even_nfft, 1e-9);
    expectClose(minimumPhase(m.h, { nFft: 601 }), m.odd_nfft, 1e-9);
    expectClose(minimumPhase(m.h_smooth, 'hilbert'), m.hilbert_smooth, 1e-9);
    // Here the amplitude has equal minima at two mirrored grid points. SciPy leaves a rounding
    // error of 1e-17 at one of them; its square root changes log(1e-10) by about 3 at that one
    // point of 8192, which is 4e-4 (measured 4.1e-4) in the result.
    expectClose(minimumPhase(m.h_remez, 'hilbert'), m.hilbert, 1e-3);
    expectRangeError(minimumPhase, [1, 1]);
    expectRangeError(minimumPhase, [0, 0, 0]);
    expectRangeError(minimumPhase, [1, NaN, 1]);
    expectRangeError(minimumPhase, m.h, { method: 'hilbert', half: false });
    expectRangeError(minimumPhase, m.h, { nFft: 5 });
    expectRangeError(minimumPhase, [1, 2, 3, 4], 'hilbert');
    expectTypeError(minimumPhase, 'h');
  });
});

describe('whittakerHenderson (row 58)', () => {
  const { y, weights } = ref.whittaker;

  it('matches for a given penalty', () => {
    for (const [name, opts] of [
      ['fixed', { lamb: 10 }],
      ['order1', { lamb: 3, order: 1 }],
      ['order3', { lamb: 50, order: 3 }],
      ['zero', { lamb: 0 }],
      ['limit', { lamb: 1e18 }],
    ] as const) {
      const got = whittakerHenderson(y, opts);
      expectClose(got.x, ref.whittaker[name].x);
      expect(got.lamb).toBe(ref.whittaker[name].lamb);
    }
    expectClose(whittakerHenderson([1, 3, 2, 4], { lamb: 2 }).x, ref.whittaker.short);
  });

  it('matches the restricted-likelihood choice of the penalty', () => {
    // The optimum is flat: a rounding error e in the criterion moves log(lamb) by about sqrt(e).
    // `exact` is the optimum in 40-digit arithmetic; SciPy is up to 8e-7 away from it
    // (relative) and this package 1.2e-6 (both measured).
    for (const [name, opts] of [
      ['reml', {}],
      ['reml3', { order: 3 }],
      ['reml_positive', { weights: weights.map((w) => w + 0.1) }],
    ] as const) {
      const got = whittakerHenderson(y, opts);
      expectClose(got.lamb, ref.whittaker[name].exact, 2e-6);
      expectClose(got.lamb, ref.whittaker[name].lamb, 5e-6);
      expectClose(got.x, ref.whittaker[name].x, 1e-7);
    }
  });

  it('ignores missing data in the automatic penalty, where SciPy has no optimum', () => {
    const { lamb, exact } = ref.whittaker.reml_weights;
    expectClose(whittakerHenderson(y, { weights }).lamb, exact, 2e-6);
    expect(lamb).toBeLessThan(1e-20);
  });

  it('fills in missing data and gives the weighted line in the limit', () => {
    const gap = y.slice();
    gap[7] = NaN;
    const filled = whittakerHenderson(gap, { lamb: 10, weights });
    expect(filled.x.every(Number.isFinite)).toBe(true);
    expectClose(filled.x, whittakerHenderson(y, { lamb: 10, weights }).x);
    // Weighted least squares by the normal equations, for weights w and not w^2.
    const sums = [0, 0, 0, 0, 0];
    y.forEach((v, i) => {
      const w = weights[i];
      [w, w * i, w * i * i, w * v, w * i * v].forEach((t, j) => (sums[j] += t));
    });
    const [s0, s1, s2, t0, t1] = sums;
    const slope = (s0 * t1 - s1 * t0) / (s0 * s2 - s1 * s1);
    const line = y.map((_, i) => (t0 - slope * s1) / s0 + slope * i);
    expectClose(whittakerHenderson(y, { lamb: 1e18, weights }).x, line);
  });

  it('rejects wrong input', () => {
    expectRangeError(whittakerHenderson, [1, 2]);
    expectRangeError(whittakerHenderson, []);
    expectRangeError(whittakerHenderson, [1, NaN, 2, 3]);
    expectRangeError(whittakerHenderson, [1, 2, 3], { lamb: -1 });
    expectRangeError(whittakerHenderson, [1, 2, 3], { order: 0 });
    expectRangeError(whittakerHenderson, [1, 2, 3], { weights: [1, 1] });
    expectRangeError(whittakerHenderson, [1, 2, 3], { weights: [1, -1, 1] });
    expectTypeError(whittakerHenderson, ['1', 2, 3]);
    expectTypeError(whittakerHenderson, [1, 2, 3], { lamb: 'gcv' });
  });
});

describe('root sets', () => {
  it('sos2zpk pads a first-order section with roots at zero', () => {
    expectRootSet(sos2zpk([[1, 1, 0, 1, -0.5, 0]]).p, [
      { re: 0.5, im: 0 },
      { re: 0, im: 0 },
    ]);
  });
});
