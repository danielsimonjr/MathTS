/** #1622: `icwt` against the dense least-squares solution of NumPy (`icwt-1622-ref.py`). */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { cwt, icwt, matrix } from '../../../src/index.js';

const { cases } = JSON.parse(
  readFileSync(new URL('./icwt-1622-ref.json', import.meta.url), 'utf8')
) as {
  cases: Array<{
    wavelet: string;
    scales: number[];
    signal: number[] | null;
    coeffs: number[][];
    solution: number[];
  }>;
};

const gap = (a: number[], b: number[]): number =>
  a.reduce((worst, x, i) => Math.max(worst, Math.abs(x - b[i])), a.length === b.length ? 0 : NaN);

describe('#1622 icwt', () => {
  it.each(cases)('$wavelet at $scales', ({ wavelet, scales, signal, coeffs, solution }) => {
    expect(gap(icwt(coeffs, scales, wavelet), solution)).toBeLessThan(1e-9);
    if (signal !== null) {
      // The coefficients of the reference are those of our cwt.
      cwt(signal, scales, wavelet).forEach((row, i) =>
        expect(gap(row, coeffs[i])).toBeLessThan(1e-13)
      );
      expect(gap(icwt(cwt(signal, scales, wavelet), scales, wavelet), signal)).toBeLessThan(1e-9);
    }
  });

  it('keeps a matrix in its form and gives an empty signal back', () => {
    const { coeffs, scales, solution } = cases[0];
    const out = icwt(DenseMatrix.fromArray(coeffs), scales);
    expect(out).toBeInstanceOf(DenseMatrix);
    expect(gap((out as DenseMatrix).toArray().flat() as number[], solution)).toBeLessThan(1e-9);
    // A mathjs matrix keeps the shape of the Array result: a list.
    const boxed: unknown = icwt(matrix(coeffs), scales);
    expect((boxed as { size: () => number[] }).size()).toEqual([solution.length]);
    expect(icwt([[]], [1])).toEqual([]);
    expect(icwt([[0, 0, 0]], [1])).toEqual([0, 0, 0]);
  });

  it('checks its arguments', () => {
    expect(() => icwt([[1, 2]], [1, 2])).toThrow(RangeError);
    expect(() => icwt([[1, 2]], [0])).toThrow(RangeError);
    expect(() => icwt([[1, 2]], [NaN])).toThrow(RangeError);
    expect(() => icwt([[1, NaN]], [1])).toThrow(RangeError);
    expect(() => icwt([[1, 2], [1]], [1, 2])).toThrow(RangeError);
    expect(() => icwt([[1, 2]], [1], 'haar')).toThrow(RangeError);
    expect(() => Reflect.apply(icwt, undefined, [[1, 2], [1]])).toThrow(TypeError);
    expect(() => Reflect.apply(icwt, undefined, [null, [1]])).toThrow(TypeError);
    expect(() => Reflect.apply(icwt, undefined, ['text', [1]])).toThrow(TypeError);
  });
});
