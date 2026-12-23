/**
 * Interpolating N-D transforms against scipy.ndimage 1.18.1 (#1674 rows 2, 50, 53, 55, 79;
 * #1675 rows 13, 15, 16). Reference values: `geom-transforms-ref.py`.
 */
import { describe, expect, it } from 'vitest';
import {
  geometricTransform,
  mapCoordinates,
  ndAffineTransform,
  ndRotate,
  ndShift,
  ndZoom,
  splineFilter,
  splineFilter1d,
  type NDImage,
} from '../../../src/index.js';
import { expectClose, loadFixture, mistyped, runCases } from './oracle-cases.js';

const fixture = loadFixture(new URL('./geom-transforms-ref.json', import.meta.url));
runCases('interpolating transforms: scipy.ndimage reference', fixture);
const img = fixture.inputs.img as number[][];

describe('geometricTransform', () => {
  it('equals map_coordinates at the mapped points, for every order', () => {
    const map = ([r, c]: number[]): number[] => [0.8 * r + 0.3, r - 0.4 * c + 1.1];
    for (const order of [0, 1, 2, 3, 4, 5]) {
      const rows = Array.from({ length: 6 }, (_, r) =>
        Array.from({ length: 7 }, (_, c) => map([r, c]))
      );
      const direct = mapCoordinates(
        img,
        [0, 1].map((d) => rows.map((row) => row.map((p) => p[d]))),
        { order }
      );
      expectClose(geometricTransform(img, map, { order }), direct, 0);
    }
  });

  it('reproduces the examples of the SciPy documentation', () => {
    // scipy.ndimage.geometric_transform docstring; b is an integer array there, so SciPy rounds.
    const a = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [9, 10, 11],
    ];
    const half = geometricTransform(a, ([r, c]) => [r - 0.5, c - 0.5]) as number[][];
    const printed = [
      [0, 0, 0],
      [0, 1.362, 2.738],
      [0, 4.812, 6.187],
      [0, 8.263, 9.637],
    ];
    expectClose(half, printed, 6e-5); // three printed decimals of values up to 9.6
    const b = [1, 2, 3, 4, 5];
    const by3 = ([i]: number[]): number[] => [i - 3];
    const rounded = (mode: 'constant' | 'nearest' | 'reflect' | 'wrap'): number[] =>
      (geometricTransform(b, by3, { mode }) as number[]).map(Math.round);
    expect(rounded('constant')).toEqual([0, 0, 0, 1, 2]);
    expect(rounded('nearest')).toEqual([1, 1, 1, 1, 2]);
    expect(rounded('reflect')).toEqual([3, 2, 1, 1, 2]);
    expect(rounded('wrap')).toEqual([2, 3, 4, 1, 2]);
  });

  it('accepts another output shape and rank', () => {
    expect(geometricTransform(img, ([i]) => [i, i], { outputShape: [4], order: 1 })).toEqual(
      [0, 1, 2, 3].map((i) => img[i][i])
    );
  });
});

describe('interpolating transforms: edge cases', () => {
  it('interpolates the samples exactly for every order and mode', () => {
    const grid = [0, 1].map((d) => img.map((row, r) => row.map((_, c) => (d === 0 ? r : c))));
    for (const order of [0, 1, 2, 3, 4, 5]) {
      for (const mode of ['constant', 'mirror', 'reflect', 'nearest', 'grid-wrap'] as const) {
        // The 12-sample padding of 'nearest' truncates the prefilter at |z|^12, 4e-5 for order 5.
        const tol = mode === 'nearest' ? 1e-4 : 1e-12;
        expectClose(mapCoordinates(img, grid, { order, mode }), img, tol);
      }
    }
  });

  it('handles empty input, single samples and non-finite values', () => {
    expect(ndShift([], 1)).toEqual([]);
    expect(splineFilter1d([], 3)).toEqual([]);
    expect(mapCoordinates([], [[0, 1]], { cval: 9 })).toEqual([9, 9]);
    expect(splineFilter1d([5], 3)).toEqual([5]);
    expect(mapCoordinates([1, 2], [[NaN, Infinity]], { order: 1 })).toEqual([NaN, 0]);
    expect(mapCoordinates([1, 2], [[-Infinity, Infinity]], { mode: 'nearest' })).toEqual([
      expect.closeTo(1, 6),
      expect.closeTo(2, 6),
    ]);
    expect(ndShift([1, NaN, 3], 0, { order: 0 })).toEqual([1, NaN, 3]);
  });

  it('rejects bad arguments with a clear error', () => {
    const bad = mistyped<NDImage>('x');
    expect(() => ndZoom(bad, 2)).toThrow(TypeError);
    expect(() => ndZoom([1, 2], 0)).toThrow(RangeError);
    expect(() => ndZoom([1, 2], [1, 2])).toThrow(RangeError);
    expect(() => ndShift([[1, 2], [3]], 1)).toThrow(TypeError);
    expect(() => ndShift([1, 2], NaN)).toThrow(RangeError);
    expect(() => ndRotate([1, 2, 3], 10)).toThrow(RangeError);
    expect(() => ndRotate(img, Infinity)).toThrow(RangeError);
    expect(() => ndRotate(img, 10, { axes: [0, 0] })).toThrow(RangeError);
    expect(() => mapCoordinates(img, [[1]])).toThrow(RangeError);
    expect(() => mapCoordinates(img, [[1], [1, 2]])).toThrow(RangeError);
    expect(() => mapCoordinates([1], [[0]], { order: 6 })).toThrow(RangeError);
    expect(() => mapCoordinates([1], [[0]], { mode: mistyped('edge') })).toThrow(TypeError);
    expect(() => splineFilter([1, 2], 1)).toThrow(RangeError);
    expect(() => splineFilter1d([1, 2], 3, 1)).toThrow(RangeError);
    expect(() => ndAffineTransform(img, [[1, 0]])).toThrow(RangeError);
    expect(() =>
      ndAffineTransform(img, [
        [1, 0, 0],
        [0, 1, 0],
        [0, 1, 1],
      ])
    ).toThrow(RangeError);
    expect(() => geometricTransform([1, 2], () => [0, 0])).toThrow(TypeError);
  });
});
