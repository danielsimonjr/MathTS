/**
 * Morphology, labels and distances (#1674, #1675): identities, results that the JSON fixtures
 * cannot hold (maps, callbacks, indices) and edge cases. The expected values are published
 * examples (SciPy and MATLAB documentation) or follow from the definitions.
 */
import { describe, expect, it } from 'vitest';
import type { NDImage } from '../../../src/image/index.js';
import {
  applylut,
  binaryClosing,
  binaryDilation,
  binaryErosion,
  binaryFillHoles,
  binaryHitOrMiss,
  binaryOpening,
  binaryPropagation,
  bwhitmiss,
  bwlookup,
  bwmorph,
  bwmorph3,
  bwpack,
  bwperim,
  bwskel,
  bwulterode,
  bwunpack,
  conndef,
  distanceTransformBf,
  distanceTransformCdt,
  distanceTransformEdt,
  findObjects,
  generateBinaryStructure,
  greyClosing,
  greyDilation,
  greyErosion,
  greyOpening,
  imbothat,
  imclearborder,
  imclose,
  imdilate,
  imerode,
  imextendedmax,
  imextendedmin,
  imfill,
  imhmax,
  imhmin,
  imimposemin,
  imkeepborder,
  imopen,
  imreconstruct,
  imregionalmax,
  imregionalmin,
  imtophat,
  labeledComprehension,
  makelut,
  morphologicalGradient,
  morphologicalLaplace,
  ndLabel,
  offsetstrel,
  strel,
  sumLabels,
  valueIndices,
  watershedIft,
} from '../../../src/image/index.js';
import { mistyped } from './oracle-cases.js';

const wrong = mistyped<number[][]>('image');
const ragged = [[1, 2], [3]];
const square = [
  [1, 1, 1],
  [1, 1, 1],
  [1, 1, 1],
];

describe('labels and measurements', () => {
  // The example array of the scipy.ndimage.value_indices documentation.
  const a = [
    [2, 0, 0, 0, 0, 0],
    [0, 2, 0, 0, 0, 0],
    [1, 1, 1, 0, 2, 0],
    [0, 0, 0, 0, 3, 3],
  ];

  it('valueIndices lists the positions of every value (SciPy docs)', () => {
    const map = valueIndices(a);
    expect([...map.keys()].sort()).toEqual([0, 1, 2, 3]);
    expect(map.get(1)).toEqual([
      [2, 2, 2],
      [0, 1, 2],
    ]);
    expect(map.get(2)).toEqual([
      [0, 1, 2],
      [0, 1, 4],
    ]);
    expect(map.get(3)).toEqual([
      [3, 3],
      [4, 5],
    ]);
    expect(map.get(0)?.[0]).toHaveLength(16);
    expect([...valueIndices(a, { ignoreValue: 0 }).keys()].sort()).toEqual([1, 2, 3]);
    expect(valueIndices([]).size).toBe(0);
    expect(() => valueIndices([1.5])).toThrow(RangeError);
  });

  it('labeledComprehension applies the function to each label (SciPy docs)', () => {
    const x = [
      [1, 2, 0, 0],
      [5, 3, 0, 4],
      [0, 0, 0, 7],
      [9, 3, 0, 0],
    ];
    const { labels, count } = ndLabel(x);
    expect(count).toBe(3);
    const mean = (v: number[]): number => v.reduce((s, t) => s + t, 0) / v.length;
    expect(labeledComprehension(x, labels, [1, 2, 3], mean, 0)).toEqual([2.75, 5.5, 6]);
    expect(labeledComprehension(x, labels, [1, 2, 3, 4], mean, -1)).toEqual([2.75, 5.5, 6, -1]);
    expect(labeledComprehension(x, labels, 2, mean)).toBe(5.5);
    // Without an index: the elements with a positive label; without labels: every element.
    expect(labeledComprehension(x, labels, null, (v) => v.length)).toBe(8);
    expect(labeledComprehension(x, null, null, (v) => v.length)).toBe(16);
    const last = (_: number[], at?: number[]): number => at?.at(-1) ?? NaN;
    expect(labeledComprehension(x, labels, [1, 2, 3], last, 0, true)).toEqual([5, 11, 13]);
    expect(() => labeledComprehension(x, null, 1, mean)).toThrow(RangeError);
    expect(() => labeledComprehension(x, [1, 2], 1, mean)).toThrow(RangeError);
    expect(() => labeledComprehension(x, labels, 1, mistyped('mean'))).toThrow(TypeError);
  });

  it('handles empty arrays, NaN and wrong types', () => {
    expect(ndLabel([])).toEqual({ labels: [], count: 0 });
    expect(ndLabel([0, NaN, 1])).toEqual({ labels: [0, 1, 1], count: 1 });
    expect(findObjects([0, 0])).toEqual([]);
    expect(sumLabels([1, 2, 3], [1, 1, 2], [1, 2, 3])).toEqual([3, 3, 0]);
    expect(sumLabels([1, NaN], [1, 2], [1, 2])).toEqual([1, NaN]);
    expect(() => ndLabel(wrong)).toThrow(TypeError);
    expect(() => ndLabel(ragged)).toThrow(TypeError);
    expect(() => ndLabel([1, 0], [[1, 1, 1]])).toThrow(RangeError);
    expect(() => ndLabel([1, 0], [1, 1])).toThrow(RangeError);
    expect(() => findObjects([0.5])).toThrow(RangeError);
    expect(() => watershedIft([1, 2], [1])).toThrow(RangeError);
    expect(() => watershedIft([-1, 2], [1, 0])).toThrow(RangeError);
    expect(() => watershedIft([1, 2], [1.5, 0])).toThrow(RangeError);
  });
});

describe('distance transforms', () => {
  const bw = [
    [1, 1, 1, 0, 1],
    [1, 1, 1, 1, 1],
    [0, 1, 1, 1, 1],
    [1, 1, 1, 1, 1],
  ];

  it('returns the index of a closest background element', () => {
    const length = {
      euclidean: (y: number, x: number) => Math.hypot(y, x),
      taxicab: (y: number, x: number) => Math.abs(y) + Math.abs(x),
      chessboard: (y: number, x: number) => Math.max(Math.abs(y), Math.abs(x)),
    };
    for (const [result, metric] of [
      [distanceTransformEdt(bw, { returnIndices: true }), length.euclidean],
      [distanceTransformBf(bw, { returnIndices: true, metric: 'taxicab' }), length.taxicab],
      [distanceTransformCdt(bw, { returnIndices: true }), length.chessboard],
      [distanceTransformCdt(bw, { returnIndices: true, metric: 'cityblock' }), length.taxicab],
    ] as const) {
      const [rows, cols] = result.indices as number[][][];
      (result.distances as number[][]).forEach((line, r) =>
        line.forEach((d, c) => {
          expect(bw[rows[r][c]][cols[r][c]]).toBe(0);
          expect(metric(rows[r][c] - r, cols[r][c] - c)).toBeCloseTo(d, 12);
        })
      );
    }
  });

  it('gives Infinity (chamfer: -1) without a background element', () => {
    expect(distanceTransformEdt([1, 1])).toEqual([Infinity, Infinity]);
    expect(distanceTransformCdt([1, 1])).toEqual([-1, -1]);
    expect(distanceTransformEdt([1], { returnIndices: true }).indices).toEqual([[-1]]);
    expect(distanceTransformEdt([])).toEqual([]);
  });

  it('rejects bad options', () => {
    expect(() => distanceTransformEdt(bw, { sampling: 0 })).toThrow(RangeError);
    expect(() => distanceTransformEdt(bw, { sampling: [1, 2, 3] })).toThrow(RangeError);
    expect(() => distanceTransformBf(bw, { metric: mistyped('l2') })).toThrow(TypeError);
    expect(() => distanceTransformCdt(bw, { metric: [1, 1, 1] })).toThrow(RangeError);
    expect(() => distanceTransformEdt(wrong)).toThrow(TypeError);
  });
});

describe('lookup tables and bwmorph', () => {
  it('makelut calls the function with every neighbourhood, column by column', () => {
    // MATLAB documentation: the 2-by-2 table of "at least two pixels are set".
    expect(makelut((x) => x.flat().reduce((a, b) => a + b, 0) >= 2, 2)).toEqual([
      0, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1,
    ]);
    expect(makelut((x) => x[1][0], 2).slice(0, 4)).toEqual([0, 0, 1, 1]);
    const centre = makelut((x) => x[1][1], 3);
    expect(centre).toHaveLength(512);
    expect(bwlookup(square, centre)).toEqual(square);
    expect(
      applylut(
        [[0, 1]],
        makelut((x) => x[0][1], 2)
      )
    ).toEqual([[1, 0]]);
    expect(() => makelut(() => 1, mistyped(4))).toThrow(RangeError);
    expect(() => makelut(() => mistyped('a'), 2)).toThrow(TypeError);
    expect(() => bwlookup(square, [1, 2, 3])).toThrow(RangeError);
  });

  it('bwmorph: n = 0, limits and errors', () => {
    expect(bwmorph(square, 'erode', 0)).toEqual(square);
    expect(bwmorph(square, 'shrink', Infinity).flat().filter(Boolean)).toHaveLength(1);
    expect(bwmorph([[2, NaN, 0]], 'clean')).toEqual([[1, 1, 0]]);
    expect(() => bwmorph(square, mistyped('melt'))).toThrow(TypeError);
    expect(() => bwmorph(square, 'thin', -1)).toThrow(RangeError);
    expect(() => bwmorph(square, 'thin', 1.5)).toThrow(RangeError);
    expect(() => bwmorph(wrong, 'thin')).toThrow(TypeError);
    expect(() => bwmorph3(mistyped(square), 'fill')).toThrow(TypeError);
    expect(() => bwmorph3([[[1]]], mistyped('thin'))).toThrow(TypeError);
  });

  it('bwskel removes the branches below the minimum length', () => {
    // A bar with a spur of two pixels above its middle.
    const bar = [
      [0, 0, 0, 0, 1, 0, 0, 0, 0],
      [0, 0, 0, 0, 1, 0, 0, 0, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
    ];
    const count = (m: NDImage): number => (m as number[][]).flat().reduce((s, v) => s + v, 0);
    const all = count(bwskel(bar));
    expect(bwskel(bar, { minBranchLength: 1 })).toEqual(bwskel(bar));
    const pruned = bwskel(bar, { minBranchLength: 3 });
    expect((pruned as number[][])[0]).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(count(pruned)).toBeLessThan(all);
    expect(count(pruned)).toBeGreaterThanOrEqual(8);
    expect(bwskel([])).toEqual([]);
    expect(() => bwskel(bar, { minBranchLength: -1 })).toThrow(RangeError);
    expect(() => bwskel([1, 1])).toThrow(TypeError);
  });

  it('bwpack and bwunpack are inverse', () => {
    const tall = Array.from({ length: 70 }, (_, r) => [r % 3 === 0 ? 1 : 0, r % 32 === 31 ? 1 : 0]);
    const packed = bwpack(tall);
    expect(packed).toHaveLength(3);
    expect(packed[0][1]).toBe(2 ** 31);
    expect(bwunpack(packed, 70)).toEqual(tall);
    expect(bwunpack(packed)).toHaveLength(96);
    expect(() => bwunpack([[-1]])).toThrow(RangeError);
    expect(() => bwunpack([[1]], 40)).toThrow(RangeError);
  });
});

describe('morphology: identities and edge cases', () => {
  const bw = [
    [0, 1, 1, 0, 1],
    [1, 1, 1, 0, 0],
    [0, 1, 0, 1, 1],
  ];
  const grey = [
    [3, 9, 2, 8],
    [4, 1, 7, 7],
    [6, 5, 0, 2],
  ];

  it('opening and closing are idempotent and ordered', () => {
    const le = (a: NDImage, b: NDImage): boolean =>
      (a as number[][]).flat().every((v, i) => v <= (b as number[][]).flat()[i]);
    const se = strel('square', 2);
    for (const [open, close] of [
      [(m: NDImage) => imopen(m, se), (m: NDImage) => imclose(m, se)],
      [(m: NDImage) => greyOpening(m, { size: 2 }), (m: NDImage) => greyClosing(m, { size: 2 })],
    ]) {
      expect(open(open(grey))).toEqual(open(grey));
      expect(close(close(grey))).toEqual(close(grey));
      expect(le(open(grey), grey) && le(grey, close(grey))).toBe(true);
    }
    expect(binaryOpening(binaryOpening(bw))).toEqual(binaryOpening(bw));
  });

  it('H-transforms and regional extrema of a constant image', () => {
    const flat = [
      [5, 5],
      [5, 5],
    ];
    expect(imregionalmax(flat)).toEqual([
      [1, 1],
      [1, 1],
    ]);
    expect(imregionalmin(flat)).toEqual(imregionalmax(flat));
    expect(imhmax(flat, 2)).toEqual([
      [3, 3],
      [3, 3],
    ]);
    expect(imhmin(flat, 0)).toEqual(flat);
    expect(imextendedmax(grey, 0)).toEqual(imregionalmax(grey));
    expect(imextendedmin(grey, 0)).toEqual(imregionalmin(grey));
    // The marked element becomes the only regional minimum.
    const marker = [
      [0, 0, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 0],
    ];
    expect(imregionalmin(imimposemin(grey, marker))).toEqual(marker);
  });

  it('imclearborder and imkeepborder split the image at the chosen borders', () => {
    const image = [
      [0, 1, 0, 0, 0],
      [0, 0, 0, 1, 0],
      [1, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
    ];
    const kept = imkeepborder(image, { borders: ['top'] });
    expect(kept).toEqual([
      [0, 1, 0, 0, 0],
      [0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
    ]);
    expect(imclearborder(image, { borders: ['top'] })).toEqual([
      [0, 0, 0, 0, 0],
      [0, 0, 0, 1, 0],
      [1, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
    ]);
    expect(() => imkeepborder(image, { borders: [mistyped<'top'>('up')] })).toThrow(TypeError);
  });

  it('keeps empty arrays empty', () => {
    for (const f of [
      binaryErosion,
      binaryDilation,
      binaryClosing,
      binaryFillHoles,
      binaryPropagation,
      binaryHitOrMiss,
    ]) {
      expect(f([])).toEqual([]);
    }
    expect(greyErosion([], { size: 3 })).toEqual([]);
    expect(morphologicalLaplace([], { size: 3 })).toEqual([]);
  });

  it('reads NaN as true in binary functions and rejects it where an order is needed', () => {
    expect(binaryDilation([0, 0, NaN, 0])).toEqual([0, 1, 1, 1]);
    expect(bwperim([[NaN]])).toEqual([[1]]);
    for (const f of [imregionalmax, imregionalmin, imclearborder, imfill]) {
      expect(() => f([[NaN, 1]])).toThrow(RangeError);
    }
    expect(greyDilation([1, Infinity, 3], { size: 3 })).toEqual([Infinity, Infinity, Infinity]);
  });

  it('rejects bad arguments with a clear error', () => {
    expect(() => binaryErosion(wrong)).toThrow(TypeError);
    expect(() => binaryErosion(ragged)).toThrow(TypeError);
    expect(() => binaryErosion(bw, { structure: [1, 1, 1] })).toThrow(RangeError);
    expect(() => binaryErosion(bw, { mask: [[1]] })).toThrow(RangeError);
    expect(() => binaryErosion(bw, { origin: 2 })).toThrow(RangeError);
    expect(() => binaryErosion(bw, { axes: [0, 5] })).toThrow(RangeError);
    expect(() => binaryDilation(bw, { iterations: 1.5 })).toThrow(RangeError);
    expect(() => greyErosion(grey, {})).toThrow(TypeError);
    expect(() => greyErosion(grey, { size: 0 })).toThrow(RangeError);
    expect(() => morphologicalGradient(wrong, { size: 3 })).toThrow(TypeError);
    expect(() => generateBinaryStructure(0, 1)).toThrow(RangeError);
    expect(() => generateBinaryStructure(mistyped('2'), 1)).toThrow(TypeError);
    expect(() => conndef(5)).toThrow(RangeError);
    expect(() => strel('disk', -1)).toThrow(RangeError);
    expect(() => strel('disk', 3, mistyped(5))).toThrow(RangeError);
    expect(() => strel('octagon', 4)).toThrow(RangeError);
    expect(() => strel(mistyped<'square'>('star'), 4)).toThrow(TypeError);
    expect(() => offsetstrel([[1, 1]], [[1]])).toThrow(RangeError);
    for (const f of [imdilate, imerode, imopen, imclose, imtophat, imbothat]) {
      expect(() => f(wrong, square)).toThrow(TypeError);
      expect(() => f(grey, mistyped('disk'))).toThrow(TypeError);
      expect(() => f(grey, [[0, 0]])).toThrow(RangeError);
    }
    expect(() => bwhitmiss(bw, [[1, 1]], [[1, 0]])).toThrow(RangeError);
    expect(() => bwhitmiss(bw, [[2]])).toThrow(RangeError);
    expect(() => bwperim(bw, mistyped(5))).toThrow(RangeError);
    expect(() => bwulterode(bw, mistyped('l1'))).toThrow(TypeError);
    expect(() => imreconstruct(grey, [[1]])).toThrow(RangeError);
    expect(() => imreconstruct([[9]], [[1]])).toThrow(RangeError);
    expect(() => imfill(bw, [[9, 9]])).toThrow(RangeError);
    expect(() => imhmax(grey, -1)).toThrow(RangeError);
    expect(() => imimposemin(grey, [[1]])).toThrow(RangeError);
  });
});
