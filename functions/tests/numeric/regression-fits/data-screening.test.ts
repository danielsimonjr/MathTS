/**
 * Tests for the data preparation functions of #1643: matchNaN, filterNaN, markNaN, trim, IsNaN,
 * localmax, localmin, prepareCurveData, prepareSurfaceData, excludedata.
 *
 * Mathcad and MATLAB are not available; the functions select entries, so the expected values
 * follow from the documented definitions by hand, and the extrema are compared with a direct
 * transcription of the definition on pseudo-random data.
 */

import { describe, it, expect } from 'vitest';
import {
  excludedata,
  filterNaN,
  fitCurve,
  IsNaN,
  localmax,
  localmin,
  markNaN,
  matchNaN,
  prepareCurveData,
  prepareSurfaceData,
  trim,
} from '../../../src/index.js';

describe('missing values', () => {
  const M = [
    [1, 2, 3],
    [4, NaN, 6],
    [NaN, 8, NaN],
    [7, 8, 9],
  ];

  it('matchNaN, filterNaN and trim', () => {
    expect(matchNaN([NaN, 1, NaN])).toEqual([0, 2]);
    expect(matchNaN(M)).toEqual([
      [1, 1],
      [2, 0],
      [2, 2],
    ]);
    expect(matchNaN([1, 2])).toEqual([]);
    expect(filterNaN([NaN, 1, Infinity, NaN])).toEqual([1, Infinity]);
    expect(filterNaN(M)).toEqual([M[0], M[3]]);
    // filterNaN(M) = trim(M, matchNaN(M))
    expect(trim(M, matchNaN(M))).toEqual(filterNaN(M));
    expect(trim([10, 20, 30, 40], [3, 1, 1])).toEqual([10, 30]);
    expect(trim([10, 20], 0)).toEqual([20]);
    expect(trim(M, [0, 1, 2])).toEqual([M[3]]);
    expect(filterNaN([])).toEqual([]);
  });

  it('markNaN copies its input', () => {
    const v = [1, 2, 3];
    expect(markNaN(v, [1])).toEqual([1, NaN, 3]);
    expect(v).toEqual([1, 2, 3]);
    expect(
      markNaN(
        [
          [1, 2],
          [3, 4],
        ],
        [[0, 1], 1]
      )
    ).toEqual([
      [1, NaN],
      [NaN, NaN],
    ]);
    expect(matchNaN(markNaN([5, 6, 7], [0, 2]))).toEqual([0, 2]);
  });

  it('IsNaN tests a value or each entry', () => {
    expect(IsNaN(NaN)).toBe(true);
    expect(IsNaN(1)).toBe(false);
    expect(IsNaN([1, NaN])).toEqual([false, true]);
  });

  it('check the input', () => {
    expect(() => trim([1, 2], [2])).toThrow(RangeError);
    expect(() => trim([1, 2], [-1])).toThrow(RangeError);
    expect(() => trim([1, 2], [0.5])).toThrow(RangeError);
    expect(() => trim([1, 2], 'a' as never)).toThrow(TypeError);
    expect(() => trim([1, 2], [[0, 1]] as never)).toThrow(TypeError);
    expect(() => markNaN([1, 2], [5])).toThrow(RangeError);
    expect(() => markNaN([[1, 2]], [[0, 2]])).toThrow(RangeError);
    expect(() => filterNaN('1,2' as never)).toThrow(TypeError);
  });
});

describe('localmax and localmin', () => {
  const wave = (i: number): number => Math.sin(i * 0.9) + 0.6 * Math.cos(i * 2.3) + 0.001 * i;

  it('match the definition on a curve', () => {
    const rows = Array.from({ length: 40 }, (_, i) => [i / 2, wave(i)]);
    for (const w of [1, 2, 5]) {
      const expected = rows.filter(([, y], i) => {
        const near = rows.slice(Math.max(0, i - w), i + w + 1).map((r) => r[1]);
        return i > 0 && i < 39 && near.filter((v) => v >= y).length === 1;
      });
      expect(expected.length).toBeGreaterThan(0);
      expect(localmax(rows, w)).toEqual(expected);
      const negative = rows.map(([x, y]) => [x, -y]);
      expect(localmin(negative, w)).toEqual(expected.map(([x, y]) => [x, -y]));
    }
    expect(localmax(rows)).toEqual(localmax(rows, 1));
  });

  it('match the definition on a surface', () => {
    const x = Array.from({ length: 12 }, (_, i) => i * 0.5);
    const y = Array.from({ length: 10 }, (_, j) => 10 + j);
    const z = x.map((_, i) => y.map((__, j) => wave(i) + wave(j + 3)));
    for (const w of [1, 2]) {
      const expected: number[][] = [];
      for (let i = 1; i < 11; i++) {
        for (let j = 1; j < 9; j++) {
          const block = z
            .slice(Math.max(0, i - w), i + w + 1)
            .flatMap((r) => r.slice(Math.max(0, j - w), j + w + 1));
          if (block.filter((v) => v >= z[i][j]).length === 1) expected.push([x[i], y[j], z[i][j]]);
        }
      }
      expect(expected.length).toBeGreaterThan(0);
      expect(localmax(x, y, z, w)).toEqual(expected);
      expect(
        localmin(
          x,
          y,
          z.map((r) => r.map((v) => -v)),
          w
        )
      ).toEqual(expected.map(([a, b, c]) => [a, b, -c]));
    }
  });

  it('ignore plateaus and NaN', () => {
    expect(
      localmax([
        [0, 0],
        [1, 2],
        [2, 2],
        [3, 0],
      ])
    ).toEqual([]);
    expect(
      localmax([
        [0, 0],
        [1, 2],
        [2, NaN],
        [3, 0],
      ])
    ).toEqual([]);
  });

  it('check the input', () => {
    expect(() => localmax([1, 2, 3] as never)).toThrow(TypeError);
    expect(() => localmax([[1, 2, 3]])).toThrow(RangeError);
    expect(() =>
      localmax(
        [
          [0, 0],
          [1, 1],
          [2, 0],
        ],
        2
      )
    ).toThrow(RangeError);
    expect(() =>
      localmax(
        [
          [0, 0],
          [1, 1],
          [2, 0],
        ],
        1.5
      )
    ).toThrow(RangeError);
    expect(() => localmax([1, 2], [1, 2], [[1, 2]])).toThrow(RangeError);
  });
});

describe('prepareCurveData and prepareSurfaceData', () => {
  it('flatten by columns and drop points that are not finite', () => {
    expect(
      prepareCurveData(
        [
          [1, 2],
          [3, 4],
        ],
        [
          [5, NaN],
          [7, 8],
        ]
      )
    ).toEqual({ x: [1, 3, 4], y: [5, 7, 8] });
    expect(prepareCurveData([], [4, Infinity, 6])).toEqual({ x: [1, 3], y: [4, 6] });
    expect(prepareCurveData([1, 2, 3], [4, 5, 6], [1, NaN, 2])).toEqual({
      x: [1, 3],
      y: [4, 6],
      w: [1, 2],
    });
    expect(prepareCurveData([], [])).toEqual({ x: [], y: [] });
  });

  it('build the grid of a table', () => {
    const s = prepareSurfaceData(
      [1, 2, 3],
      [10, 20],
      [
        [11, 12, 13],
        [21, NaN, 23],
      ]
    );
    expect(s).toEqual({
      x: [1, 1, 2, 3, 3],
      y: [10, 20, 10, 10, 20],
      z: [11, 21, 12, 13, 23],
    });
    expect(prepareSurfaceData([1, 2], [3, 4], [5, 6], [1, 2])).toEqual({
      x: [1, 2],
      y: [3, 4],
      z: [5, 6],
      w: [1, 2],
    });
  });

  it('check the input', () => {
    expect(() => prepareCurveData([1, 2], [1, 2, 3])).toThrow(RangeError);
    expect(() => prepareCurveData('x' as never, [1])).toThrow(TypeError);
    expect(() =>
      prepareSurfaceData(
        [1, 2],
        [1, 2, 3],
        [
          [1, 2, 3],
          [4, 5, 6],
        ]
      )
    ).toThrow(RangeError);
  });
});

describe('excludedata', () => {
  const x = [0, 1, 2, 3, 4];
  const y = [5, 1, 50, 2, NaN];

  it('marks the points outside a domain, range or box, or by index', () => {
    expect(excludedata(x, y, { domain: [1, 3] })).toEqual([true, false, false, false, true]);
    expect(excludedata(x, y, { range: [0, 10] })).toEqual([false, false, true, false, true]);
    expect(excludedata(x, y, { box: [1, 4, 0, 10] })).toEqual([true, false, true, false, true]);
    expect(excludedata(x, y, { indices: [2] })).toEqual([false, false, true, false, false]);
  });

  it('works as the exclude option of a fit', () => {
    const line = [1, 3, 500, 7, 9];
    const f = fitCurve(x, line, 'poly1', { exclude: excludedata(x, line, { range: [0, 10] }) });
    expect(f.coefficients[0]).toBeCloseTo(2, 12);
    expect(f.coefficients[1]).toBeCloseTo(1, 12);
  });

  it('checks the rule', () => {
    expect(() => excludedata(x, y, {} as never)).toThrow(TypeError);
    expect(() => excludedata(x, y, { domain: [1, 3], range: [0, 1] } as never)).toThrow(TypeError);
    expect(() => excludedata(x, y, { domain: [3, 1] })).toThrow(RangeError);
    expect(() => excludedata(x, y, { box: [0, 1] })).toThrow(RangeError);
    expect(() => excludedata(x, y, { indices: [9] })).toThrow(RangeError);
    expect(() => excludedata(x, [1], { indices: [0] })).toThrow(RangeError);
  });
});
