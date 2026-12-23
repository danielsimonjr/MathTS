/**
 * Issue #1620: signal rows 6, 22, 32, 36, 39, 44, 46, 47 against SciPy 1.18.1, NumPy 2.5.5 and
 * PyWavelets (`transform-matrices-1620-ref.py` writes `transform-matrices-1620-ref.json`).
 */
import { describe, expect, it } from 'vitest';
import { HadamardMatrix, hadamardMatrix } from '../../../src/composite/index.js';
import {
  Cepstrogram,
  DiscreteChirpZTransform,
  DiscreteHadamardTransform,
  DiscreteWaveletPacketTransform,
  FourierDCTMatrix,
  FourierDSTMatrix,
  InverseWaveletPacketTransform,
  type TrigTransformType,
  getWindow,
} from '../../../src/signal/index.js';
import { periodogram, windowFunction } from '../../../src/typed/signal.js';
import { wrongType } from '../../cas/exact-text.js';
import ref from './transform-matrices-1620-ref.json' with { type: 'json' };

const near = (got: readonly number[], want: readonly number[], tolerance: number): void => {
  expect(got.length).toBe(want.length);
  got.forEach((v, k) => expect(Math.abs(v - want[k])).toBeLessThan(tolerance));
};
const multiply = (A: number[][], B: number[][]): number[][] =>
  A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
const identity = (M: number[][]): void =>
  M.forEach((r, i) =>
    near(
      r,
      r.map((_, j) => Number(i === j)),
      1e-14
    )
  );

describe('boxcar window (row 6)', () => {
  it('is the rectangular window everywhere', () => {
    expect(windowFunction(4, 'boxcar')).toEqual([1, 1, 1, 1]);
    expect(windowFunction(1, 'boxcar')).toEqual([1]);
    expect(getWindow('boxcar', 3)).toEqual([1, 1, 1]);
    const { x, nfft, twosided } = ref.periodogram;
    const a = periodogram(x, { nfft, window: 'boxcar' }) as { psd: number[] };
    expect(a).toEqual(periodogram(x, { nfft, window: 'rectangular' }));
    // The psd of SciPy is |X|^2/sum(w^2); periodogram here has the same shape up to one factor.
    const c = a.psd[1] / twosided[1];
    a.psd.slice(1, nfft / 2).forEach((v, k) => expect(v / twosided[k + 1]).toBeCloseTo(c, 12));
  });
});

describe('transform matrices (rows 22, 39, 46, 47)', () => {
  it.each(ref.trig)('n = $n, type $type', ({ n, type, dct, dst }) => {
    const t = type as TrigTransformType;
    const [C, S] = [FourierDCTMatrix(n, t), FourierDSTMatrix(n, t)];
    C.forEach((r, i) => near(r, dct[i], 1e-14));
    S.forEach((r, i) => near(r, dst[i], 1e-14));
    const back = ([1, 3, 2, 4] as const)[type - 1];
    identity(multiply(C, FourierDCTMatrix(n, back)));
    identity(multiply(S, FourierDSTMatrix(n, back)));
  });

  it('the default is type 2, and wrong input', () => {
    expect(FourierDCTMatrix(3)).toEqual(FourierDCTMatrix(3, 2));
    expect(() => FourierDCTMatrix(1, 1)).toThrow(RangeError);
    expect(() => FourierDSTMatrix(0)).toThrow(RangeError);
    expect(() => FourierDSTMatrix(3, wrongType<TrigTransformType>(5))).toThrow(RangeError);
  });

  it('Hadamard matrices in every order', () => {
    expect(hadamardMatrix(8)).toEqual(ref.hadamard.natural);
    expect(hadamardMatrix(8, { order: 'walsh' })).toEqual(ref.hadamard.walsh);
    expect(hadamardMatrix(8, { order: 'sequency' })).toEqual(ref.hadamard.walsh);
    const c = Math.sqrt(8);
    HadamardMatrix(8).forEach((r, i) =>
      near(
        r,
        ref.hadamard.walsh[i].map((v) => v / c),
        1e-15
      )
    );
    // Dyadic order: row k has the natural row with the reversed bits of k.
    const reversed = [0, 4, 2, 6, 1, 5, 3, 7];
    expect(hadamardMatrix(8, { order: 'dyadic' })).toEqual(
      reversed.map((k) => ref.hadamard.natural[k])
    );
    identity(multiply(HadamardMatrix(16), HadamardMatrix(16)));
    expect(HadamardMatrix(1)).toEqual([[1]]);
    expect(() => HadamardMatrix(6)).toThrow(RangeError);
    expect(() => hadamardMatrix(4, { order: wrongType<'walsh'>('x') })).toThrow(RangeError);
  });

  it('DiscreteHadamardTransform of a vector and a matrix', () => {
    const { v, walsh, hadamard, M, both } = ref.transform;
    near(DiscreteHadamardTransform(v), walsh, 1e-14);
    near(DiscreteHadamardTransform(v, { ordering: 'hadamard' }), hadamard, 1e-14);
    near(DiscreteHadamardTransform(DiscreteHadamardTransform(v)), v, 1e-14);
    DiscreteHadamardTransform(M).forEach((r, i) => near(r, both[i], 1e-14));
    // A length of 3 gets one zero.
    near(DiscreteHadamardTransform([1, 2, 3]), DiscreteHadamardTransform([1, 2, 3, 0]), 1e-15);
    expect(DiscreteHadamardTransform([])).toEqual([]);
    expect(() => DiscreteHadamardTransform(wrongType<number[][]>([[[1]]]))).toThrow(RangeError);
  });
});

describe('DiscreteChirpZTransform (row 36)', () => {
  it.each(ref.czt)('case with $points points', ({ x, points, ratio, start, y }) => {
    const got = DiscreteChirpZTransform(x, {
      start,
      ...(points === null ? {} : { points }),
      ...(ratio === null ? {} : { ratio }),
    });
    // 1e-11: SciPy itself uses Bluestein's method, whose error is about 1e-13 of the largest value.
    near(got.re, y.re, 1e-11);
    near(got.im, y.im, 1e-11);
  });

  it('real input, no points and wrong input', () => {
    const { re, im } = DiscreteChirpZTransform([1, 2, 3, 4]);
    near(re, [10, -2, -2, -2], 1e-14);
    near(im, [0, 2, 0, -2], 1e-14);
    expect(DiscreteChirpZTransform([], { points: 2 })).toEqual({ re: [0, 0], im: [0, 0] });
    expect(() => DiscreteChirpZTransform([1], { points: -1 })).toThrow(RangeError);
    expect(() => DiscreteChirpZTransform([1], { ratio: 0 })).toThrow(RangeError);
    expect(() => DiscreteChirpZTransform([1], { start: wrongType<number>('a') })).toThrow(
      TypeError
    );
  });
});

describe('DiscreteWaveletPacketTransform (row 44)', () => {
  it.each(ref.packets)('$wavelet, $levels levels', ({ wavelet, levels, x, nodes }) => {
    const t = DiscreteWaveletPacketTransform(x, wavelet, levels);
    expect(t.nodes.map((v) => v.index.map((b) => 'ad'[b]).join(''))).toEqual(
      nodes.map((v) => v.path)
    );
    // 1e-11: the filter table of `dwt` differs from PyWavelets in the last digits (measured 2.1e-12
    // for sym4).
    t.nodes.forEach((v, k) => near(v.values, nodes[k].values, 1e-11));
    near(InverseWaveletPacketTransform(t), x, 1e-11);
  });

  it('the default depth and wrong input', () => {
    expect(DiscreteWaveletPacketTransform([1, 2, 3, 4, 5, 6, 7, 8]).levels).toBe(3);
    expect(() => DiscreteWaveletPacketTransform([1, 2, 3])).toThrow(RangeError);
    expect(() => DiscreteWaveletPacketTransform([])).toThrow(RangeError);
    expect(() => DiscreteWaveletPacketTransform([1, 2], 'haar', 2)).toThrow(RangeError);
    expect(() => DiscreteWaveletPacketTransform([1, 2], 'nope')).toThrow(/unsupported wavelet/);
    expect(() => InverseWaveletPacketTransform(wrongType({}))).toThrow(TypeError);
  });
});

describe('Cepstrogram (row 32)', () => {
  it('real cepstrum of each frame with its axes', () => {
    const { x, frame, hop, values } = ref.cepstrogram;
    const r = Cepstrogram(x, { frameLength: frame, hopLength: hop, kind: 'real', sampleRate: 4 });
    expect(r.values.length).toBe(values.length);
    r.values.forEach((row, k) => near(row, values[k], 1e-12));
    near(
      r.times,
      [0, 8, 16, 24].map((s) => (s + 7.5) / 4),
      1e-15
    );
    near(
      r.quefrencies,
      Array.from({ length: 9 }, (_, k) => k / 4),
      1e-15
    );
  });

  it('empty and wrong input', () => {
    expect(Cepstrogram([])).toEqual({ values: [], times: [], quefrencies: [] });
    expect(() => Cepstrogram([1, 2], { sampleRate: 0 })).toThrow(RangeError);
    expect(() => Cepstrogram([[1]])).toThrow(RangeError);
  });
});
