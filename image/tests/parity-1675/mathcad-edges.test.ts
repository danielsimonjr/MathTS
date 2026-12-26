/**
 * Mathcad image functions (#1674, #1675): documented examples, identities and edge cases.
 */
import { describe, expect, it } from 'vitest';
import type { NDImage } from '../../src/index.js';
import {
  SHAPE_FEATURE_COLUMNS,
  concomp,
  distform,
  extractColorPlane,
  grayClose,
  grayDilate,
  grayErode,
  grayOpen,
  grayToRgb,
  horzflip,
  imageBinarize,
  imageClose,
  imageDilate,
  imageErode,
  imageOpen,
  imageScale,
  imageSkeleton,
  imageThin,
  imageThreshold,
  imageTranslate,
  iwave2d,
  momentInvariant,
  putregion,
  regGrow,
  rgbToGray,
  shapeFeatures,
  vertflip,
  wave2d,
  wavescale,
} from '../../src/index.js';
import { expectClose, mistyped } from '../parity-1674/oracle-cases.js';

const wrong = mistyped<number[][]>('image');
const img = [
  [3, 9, 2, 8],
  [4, 1, 7, 7],
  [6, 5, 0, 2],
  [6, 5, 0, 2],
];

describe('Mathcad image functions: identities', () => {
  it('moment invariants do not change under motion, scaling and quarter turns', () => {
    const shape = [
      [0, 1, 1, 1],
      [0, 0, 1, 2],
      [0, 0, 0, 3],
    ];
    const base = momentInvariant(shape);
    const turned = shape[0].map((_, c) => shape.map((row) => row[3 - c]));
    const moved = Array.from({ length: 6 }, (_, r) =>
      Array.from({ length: 7 }, (__, c) => shape[r - 2]?.[c - 1] ?? 0)
    );
    expectClose(momentInvariant(turned), base, 1e-14);
    expectClose(momentInvariant(moved), base, 1e-14);
    // A reflection changes the sign of the seventh invariant only.
    expectClose(momentInvariant(shape.toReversed()), [...base.slice(0, 6), -base[6]], 1e-14);
  });

  it('shapeFeatures names its 51 columns and marks an absent label', () => {
    expect(SHAPE_FEATURE_COLUMNS).toHaveLength(51);
    expect(new Set(SHAPE_FEATURE_COLUMNS).size).toBe(51);
    const table = shapeFeatures([
      [0, 2, 2],
      [0, 2, 2],
    ]);
    expect(table).toHaveLength(2);
    const at = (row: number[], name: string): number => row[SHAPE_FEATURE_COLUMNS.indexOf(name)];
    expect(at(table[0], 'area')).toBe(0);
    expect(at(table[0], 'centroidX')).toBeNaN();
    expect(
      ['centroidX', 'centroidY', 'area', 'left', 'right', 'top', 'bottom'].map((n) =>
        at(table[1], n)
      )
    ).toEqual([1.5, 0.5, 4, 1, 2, 0, 1]);
    expect(at(table[1], 'eccentricity')).toBe(0);
    expect(shapeFeatures([[0, 0]])).toEqual([]);
  });

  it('wave2d keeps the energy for an orthogonal wavelet and doubles a constant', () => {
    const energy = (m: number[][]): number => m.flat().reduce((s, v) => s + v * v, 0);
    expect(energy(wave2d(img, 2, { wavelet: 'haar' }))).toBeCloseTo(energy(img), 10);
    const flat = img.map((row) => row.map(() => 5));
    expectClose(
      wave2d(flat, 1),
      [
        [10, 10, 0, 0],
        [10, 10, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
      1e-14
    );
    expectClose(iwave2d(wave2d(img, 2), 2), img, 1e-14);
    const s = wavescale(flat, 1, 3, 9);
    expect(s.flat().every((v) => v >= 3 && v <= 9)).toBe(true);
  });

  it('returns independent rows for both flip directions', () => {
    const input = [
      [1, 2],
      [3, 4],
    ];
    for (const flip of [horzflip, vertflip]) {
      const result = flip(input);
      expect(result).not.toBe(input);
      for (const row of result) {
        expect(input).not.toContain(row);
        row[0] = -1;
      }
      expect(input).toEqual([
        [1, 2],
        [3, 4],
      ]);
    }
  });

  it('flips, moves and copies without a change of the input', () => {
    const copy = structuredClone(img);
    expect(horzflip(horzflip(img))).toEqual(img);
    expect(vertflip(vertflip(img))).toEqual(img);
    expect(imageTranslate(img, 0, 0)).toEqual(img);
    expect(putregion(img, [[1]], 3, 3)[3][3]).toBe(1);
    expect(imageThreshold([[NaN, 1]], 3)).toEqual([[NaN, 3]]);
    expect(imageScale([[4, 4]], 2, 8)).toEqual([[2, 2]]);
    expect(img).toEqual(copy);
  });

  it('labels, thins and grows trivial images', () => {
    expect(concomp([[0, 0]])).toEqual([[0, 0]]);
    expect(distform([[0, 0]])).toEqual([[Infinity, Infinity]]);
    expect(imageThin([[1]])).toEqual([[1]]);
    expect(imageSkeleton([[0]])).toEqual([[0]]);
    expect(
      regGrow(img, 2, 2, 1)
        .flat()
        .every((v) => v === 1)
    ).toBe(true);
    expect(regGrow(img, 2, 2, 4)).toEqual([
      [1, 1, 2, 2],
      [1, 1, 2, 2],
      [3, 3, 4, 4],
      [3, 3, 4, 4],
    ]);
  });
});

describe('Mathcad image functions: errors', () => {
  it('rejects input that is not a matrix of numbers', () => {
    const se = [[1]];
    const calls: (() => unknown)[] = [
      () => imageErode(wrong, se),
      () => imageDilate(wrong, se),
      () => imageOpen(wrong, se),
      () => imageClose(wrong, se),
      () => grayErode(wrong, se),
      () => grayDilate(wrong, se),
      () => grayOpen(wrong, se),
      () => grayClose(wrong, se),
      () => concomp(wrong),
      () => distform(wrong),
      () => horzflip(wrong),
      () => vertflip(wrong),
      () => imageBinarize(wrong, 1),
      () => imageScale(wrong),
      () => imageThreshold(wrong, 1),
      () => imageTranslate(wrong, 1, 1),
      () => putregion(wrong, se, 0, 0),
      () => putregion(img, wrong, 0, 0),
      () => rgbToGray(wrong),
      () => extractColorPlane(wrong, 1),
      () => grayToRgb(wrong, se),
      () => momentInvariant(wrong),
      () => shapeFeatures(wrong),
      () => regGrow(wrong, 2, 2, 1),
      () => imageSkeleton(wrong),
      () => imageThin(wrong),
      () => wave2d(wrong, 1),
      () => iwave2d(wrong, 1),
      () => wavescale(wrong, 1, 0, 1),
      () => imageTranslate(img, mistyped('1'), 0),
      () => putregion(img, se, mistyped('1'), 0),
      () => wave2d(img, 1, { wavelet: mistyped(3) }),
      () => imageErode(img, se, { originRow: mistyped('0') }),
      () => imageBinarize(img, undefined, 3),
    ];
    calls.forEach((f, i) => expect(f, `call ${i}`).toThrow(TypeError));
  });

  it('rejects values out of range', () => {
    const calls: (() => unknown)[] = [
      () => imageErode(img, [[0]]),
      () => imageErode(img, [[1]], { originRow: 1 }),
      () => imageErode([[NaN]], [[1]]),
      () => imageDilate(img, [[1]], { threshold: Infinity }),
      () => concomp(img, mistyped(6)),
      () => imageBinarize(img, 5, 3),
      () => imageBinarize([[NaN]], 1),
      () => imageScale([[1, Infinity]]),
      () => imageThreshold(img, NaN),
      () => imageTranslate(img, 0.5, 0),
      () => putregion(img, [[1]], 4, 0),
      () => putregion(img, [[1]], 0, -1),
      () => rgbToGray(img),
      () => rgbToGray([[[1, 2]]]),
      () => extractColorPlane([[1, 2, 3]], mistyped(4)),
      () => grayToRgb(img, [[1, 2, 3]]),
      () =>
        grayToRgb(img, [
          [2, 0, 0, 0],
          [1, 0, 0, 0],
        ]),
      () => momentInvariant([[0, 0]]),
      () => momentInvariant([[1, NaN]]),
      () => shapeFeatures([[1.5]]),
      () => shapeFeatures([[-1]]),
      () => shapeFeatures([[7]]),
      () => regGrow(img, 1, 2, 1),
      () => regGrow(img, 3, 2, 1),
      () => regGrow(img, 2, 2, 5),
      () => wave2d(img, 3),
      () => wave2d(img, 0),
      () => wave2d(img, 1, { wavelet: 'db99' }),
      () => wavescale(img, 1, 2, 1),
    ];
    calls.forEach((f, i) => expect(f, `call ${i}`).toThrow(RangeError));
  });

  it('accepts a colour image without a type cast', () => {
    const packed: NDImage = grayToRgb(
      [[1]],
      [
        [0, 0, 0, 0],
        [2, 2, 4, 6],
      ],
      { packed: true }
    );
    expect(packed).toEqual([[1, 2, 3]]);
  });
});
