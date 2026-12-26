/**
 * Differential tests of rows 10 closest_STFT_dual_window and 27 ShortTimeFFT of #1699. The oracle
 * is SciPy; its arrays are `[frequency][slice]`, as those of this package.
 */
import { describe, it, expect } from 'vitest';
import { closestStftDualWindow, ShortTimeFFT, type ShortTimeFFTOptions } from '../../src/index.js';
import {
  expectClose,
  expectRangeError,
  expectTypeError,
  spectralReference,
  type Cx,
} from './oracle-1698.js';

interface Case {
  S: Cx[][];
  f: number[];
  t: number[];
  dual: Cx[];
  win: Cx[];
  ints: number[];
  facs: [number, number];
  linear: number[][];
  part: Cx[] | number[];
  edge: Cx[][];
  even: Cx[][];
  odd: Cx[][];
  extent?: number[][];
}
type Name = 'onesided' | 'scaled' | 'magnitude' | 'centered' | 'twosided' | 'zeroEnds';
const ref = spectralReference<
  Record<Name, Case> & {
    cross: Cx[][];
    range: Cx[][];
    equal: { win: number[]; dual: number[] };
    fromDual: number[];
    fromWindow: number[];
    gauss: number[];
    cwin: Cx[];
    closest: { d1: number[]; a1: number; d2: number[]; d3: Cx[]; a3: Cx };
  }
>('shortTime');
const { x, y } = spectralReference<{ x: number[]; y: number[] }>('signals');
const { z } = spectralReference<{ z: Cx[] }>('subspace');
const real = x.slice(0, 36);
const complex = z.slice(0, 36);

const zeros = (n: number): number[] => new Array<number>(n).fill(0);
const cases: [Name, unknown, number, ShortTimeFFTOptions, unknown[]][] = [
  ['onesided', ref.gauss, 6, {}, real],
  ['scaled', ref.gauss, 7, { fftMode: 'onesided2X', scaleTo: 'psd', mfft: 32 }, real],
  [
    'magnitude',
    ref.gauss,
    5,
    { fftMode: 'onesided2X', scaleTo: 'magnitude', phaseShift: null, mfft: 27 },
    real,
  ],
  ['centered', ref.cwin, 6, { fftMode: 'centered', phaseShift: 3 }, complex],
  ['twosided', ref.cwin, 5, { fftMode: 'twosided', mfft: 31, scaleTo: 'psd' }, complex],
  ['zeroEnds', [...zeros(5), ...ref.gauss, ...zeros(9)], 4, {}, real],
];
const parts = (v: ArrayLike<number> | readonly Cx[]): unknown[] => Array.from(v as unknown[]);
const asComplex = (v: unknown): { re: number; im: number } =>
  typeof v === 'number' ? { re: v, im: 0 } : (v as Cx);

describe('ShortTimeFFT (row 27, SciPy)', () => {
  it.each(cases)('matches the %s transform', (name, win, hop, options, data) => {
    const expected = ref[name];
    const sft = new ShortTimeFFT(win as number[], hop, 20, options);
    const n = data.length;
    expectClose(sft.stft(data), expected.S, 1e-12);
    expectClose(sft.f, expected.f);
    expectClose(sft.t(n), expected.t);
    expectClose(parts(sft.win).map(asComplex), expected.win);
    expectClose(parts(sft.dualWin).map(asComplex), expected.dual, 1e-11);
    expect([
      sft.pMin,
      sft.pMax(n),
      sft.kMin,
      sft.kMax(n),
      sft.pNum(n),
      sft.fPts,
      ...sft.lowerBorderEnd,
      ...sft.upperBorderBegin(n),
    ]).toEqual(expected.ints);
    expectClose([sft.facMagnitude, sft.facPsd], expected.facs);
    expectClose(sft.spectrogram(data, { detrend: 'linear' }), expected.linear, 1e-11);
    if (expected.extent !== undefined) {
      expectClose([sft.extent(n), sft.extent(n, 'ft', true)], expected.extent);
    }
  });

  it.each(cases)('pads and inverts the %s transform', (name, win, hop, options, data) => {
    const expected = ref[name];
    const sft = new ShortTimeFFT(win as number[], hop, 20, options);
    for (const padding of ['edge', 'even', 'odd'] as const) {
      const S = sft.stft(data, { padding });
      const ends = S.map((row) => [row[0], row[1], row[row.length - 1]]);
      expectClose(ends, expected[padding], 1e-12);
    }
    const S = sft.stft(data);
    expectClose(sft.istft(S, 0, data.length), data, 1e-11);
    expectClose(
      sft.istft(S, 3, 30).map(asComplex),
      (expected.part as unknown[]).map(asComplex),
      1e-11
    );
  });

  it('gives a cross spectrogram and a range of slices', () => {
    const sft = new ShortTimeFFT(ref.gauss, 6, 20);
    expectClose(sft.spectrogram(real, {}, y.slice(0, 36)), ref.cross);
    expectClose(sft.stft(real, { p0: 1, p1: 6, kOffset: 4 }), ref.range);
  });

  it('has the constructors of SciPy', () => {
    const equal = ShortTimeFFT.fromWinEqualsDual(ref.gauss, 6, 20, {
      fftMode: 'twosided',
      scaleTo: 'unitary',
    });
    expectClose(equal.win, ref.equal.win);
    expectClose(equal.dualWin, ref.equal.dual);
    expectClose(ShortTimeFFT.fromDual(ref.gauss, 6, 20).win, ref.fromDual);
    const named = ShortTimeFFT.fromWindow(['gaussian', 4], 20, 21, 15, { scaleTo: 'magnitude' });
    expectClose(named.win, ref.fromWindow);
  });

  it('rejects wrong input', () => {
    const sft = new ShortTimeFFT(ref.gauss, 6, 20);
    expect(() => new ShortTimeFFT([], 6, 20)).toThrow(RangeError);
    expect(() => new ShortTimeFFT(ref.gauss, 0, 20)).toThrow(RangeError);
    expect(() => new ShortTimeFFT(ref.gauss, 6, -1)).toThrow(RangeError);
    expect(() => new ShortTimeFFT(ref.gauss, 6, 20, { mfft: 8 })).toThrow(RangeError);
    // A hop larger than the window has no dual window.
    expect(() => new ShortTimeFFT([1, 1], 3, 1).dualWin).toThrow(RangeError);
    expect(() => new ShortTimeFFT(ref.cwin, 6, 20)).toThrow(RangeError);
    expect(() => sft.stft(complex)).toThrow(RangeError);
    expect(() => sft.stft([1, 2])).toThrow(RangeError);
    expect(() => sft.istft([[1]])).toThrow(RangeError);
    expect(() => sft.stft('abc')).toThrow(TypeError);
  });
});

describe('closestStftDualWindow (row 10, SciPy)', () => {
  const hann = Array.from({ length: 24 }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 23));

  it('matches scipy.signal.closest_STFT_dual_window', () => {
    const c = ref.closest;
    const flat = closestStftDualWindow(ref.gauss, 6);
    expectClose(flat.dual, c.d1);
    expectClose(flat.alpha, c.a1);
    expectClose(closestStftDualWindow(ref.gauss, 6, hann, { scaled: false }).dual, c.d2);
    const cplx = closestStftDualWindow(ref.cwin, 5, hann);
    expectClose(cplx.dual, c.d3);
    expectClose(cplx.alpha, c.a3);
  });

  it('rejects wrong input', () => {
    expectRangeError(closestStftDualWindow, ref.gauss, 25);
    expectRangeError(closestStftDualWindow, ref.gauss, 6, [1, 2]);
    expectRangeError(closestStftDualWindow, [0, 1, 0, 1], 2);
    expectTypeError(closestStftDualWindow, 'hann', 2);
  });
});
