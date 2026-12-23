/**
 * Wolfram image-object rows of #1672 and #1673 against NumPy, SciPy, scikit-image and Pillow
 * (`objects-ref.py`). Wolfram Language cannot run here; the generator states the stand-in of
 * each row. Rows without an engine use the definition or identity that their test names.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as api from '../../../src/image/index.js';
import { type RefCase, expectClose, runCases } from '../parity-1672/close-to.js';

type Grid = number[][];

const ref = JSON.parse(readFileSync(new URL('./objects-ref.json', import.meta.url), 'utf8')) as {
  cases: RefCase[];
  images: { A: Grid; B: Grid; RGB: number[][][] };
};
const { A, B, RGB } = ref.images;
const grid = (rows: number, cols: number, f: (r: number, c: number) => number): Grid =>
  Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (__, c) => f(r, c)));

describe('recorded calls', () => {
  for (const fn of new Set(ref.cases.map((c) => c.fn))) {
    it(fn, () => {
      runCases(
        ref.cases.filter((c) => c.fn === fn),
        api,
        1e-12
      );
    });
  }
});

describe('image objects and pixel access', () => {
  it('image and imageType convert to the storage type (1672-54, 1673-5)', () => {
    const data = [[-3, 0.4, 128.5, 300, 70000]];
    expect(api.image(data, 'bit').data).toEqual([[0, 0, 1, 1, 1]]);
    expect(api.image(data, 'byte').data).toEqual([[0, 0, 129, 255, 255]]);
    expect(api.image(data, 'bit16').data).toEqual([[0, 0, 129, 300, 65535]]);
    expect(api.image([[0.1]], 'real32').data).toEqual([[Math.fround(0.1)]]);
    expect(api.image([[0.1]]).data).toEqual([[0.1]]);
    expect(api.imageType(api.image(data, 'byte'))).toBe('byte');
    expect([[[1, 0]], [[2]], [[256]], [[0.5]], [[0.1]]].map((d) => api.imageType(d))).toEqual([
      'bit',
      'byte',
      'bit16',
      'real32',
      'real',
    ]);
  });

  it('adds, subtracts and multiplies images (1672-55, 1672-90, 1672-80)', () => {
    const f = (g: (a: number, b: number) => number): Grid =>
      A.map((row, r) => row.map((v, c) => g(v, B[r]![c]!)));
    expect(api.imageAdd(A, B, 1)).toEqual(f((a, b) => a + b + 1));
    expect(api.imageSubtract(A, B)).toEqual(f((a, b) => a - b));
    expect(api.imageMultiply(A, B, 2)).toEqual(f((a, b) => a * b * 2));
    expect(api.imageAdd([[[1, 2, 3]]], [1, 0, -1], [[10]])).toEqual([[[12, 12, 12]]]);
  });

  it('applies functions to pixels (1672-57, 1672-58, 1672-86)', () => {
    expect(api.imageApply((p, q) => (p as number) * 2 - (q as number), [[1, 2]], [[3, 4]])).toEqual(
      [[-1, 0]]
    );
    const gray = api.imageApply((p) => (p as number[]).reduce((a, b) => a + b, 0), RGB) as Grid;
    expect(gray[1]![2]).toBe(RGB[1]![2]!.reduce((a, b) => a + b, 0));
    expect(
      api.imageApplyIndexed(
        (v, [r, c]) => (v as number) + 10 * r + c,
        [
          [1, 1],
          [1, 1],
        ]
      )
    ).toEqual([
      [1, 2],
      [11, 12],
    ]);
    const seen: unknown[] = [];
    api.imageScan(
      (v, p) => seen.push([v, p]),
      [
        [5, 6],
        [7, 8],
      ]
    );
    expect(seen).toEqual([
      [5, [0, 0]],
      [6, [0, 1]],
      [7, [1, 0]],
      [8, [1, 1]],
    ]);
  });

  it('clips and mixes with white and black (1672-61, 1673-19, 1672-26)', () => {
    expect(api.imageClip([[-1, 0.5, 2, NaN]])).toEqual([[0, 0.5, 1, NaN]]);
    expect(api.imageClip([[1, 5, 9]], [2, 6], [0, 100])).toEqual([[0, 5, 100]]);
    expectClose(api.lighter([1, 0, 0.5]), [1, 1 / 3, 2 / 3], 1e-15);
    expectClose(api.darker([1, 0, 0.5]), [2 / 3, 0, 1 / 3], 1e-15);
    expectClose(api.lighter([[0.2]], 0.5), [[0.6]], 1e-15);
    expectClose(api.darker([[0.2]], 0.5), [[0.1]], 1e-15);
  });

  it('colorRules uses the first rule that matches (1672-18)', () => {
    expect(
      api.colorRules(
        [[0, 1, 2, 3]],
        [
          [1, [1, 0, 0]],
          [
            [0, 2],
            [0, 1, 0],
          ],
          [(v) => v > 5, [9, 9, 9]],
        ],
        [0, 0, 1]
      )
    ).toEqual([
      [
        [0, 1, 0],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    ]);
  });

  it('arrayComponents numbers elements by first appearance (1672-1)', () => {
    // The examples follow the definition in the Wolfram documentation of ArrayComponents.
    expect(
      api.arrayComponents([
        ['a', 'b'],
        ['b', 'c'],
      ])
    ).toEqual([
      [1, 2],
      [2, 3],
    ]);
    expect(
      api.arrayComponents(
        [
          [1, 2],
          [1, 2],
          [3, 3],
        ],
        1
      )
    ).toEqual([1, 1, 2]);
    expect(api.arrayComponents([5, 0, 5, 7], Infinity, [[0, 0]])).toEqual([1, 0, 1, 2]);
    expect(api.arrayComponents([5, 0, 7], Infinity, [[7, 1]])).toEqual([2, 3, 1]);
  });

  it('reads, finds and replaces pixels (1673-43, 44, 6, 7, 57, 56)', () => {
    expect(api.pixelValue(A, [2, 3])).toBe(A[2]![3]);
    expect(
      api.pixelValue(RGB, [
        [0, 1],
        [5, 6],
      ])
    ).toEqual([RGB[0]![1], RGB[5]![6]]);
    expect(api.imageValue(A, [2.4, 2.6])).toBe(A[2]![3]);
    const v = api.imageValue(A, [2.25, 3.5], { resampling: 'bilinear' });
    const mid = (r: number): number => (A[r]![3]! + A[r]![4]!) / 2;
    expectClose(v, 0.75 * mid(2) + 0.25 * mid(3), 1e-15);
    const im = [
      [1, 5, 1],
      [5, 9, 2],
    ];
    expect(api.pixelValuePositions(im, 5)).toEqual([
      [0, 1],
      [1, 0],
    ]);
    expect(api.pixelValuePositions(im, 1, 1)).toEqual([
      [0, 0],
      [0, 2],
      [1, 2],
    ]);
    expect(api.imageValuePositions(im, 'max')).toEqual([[1, 1]]);
    expect(api.imageValuePositions(im, 'min')).toEqual([
      [0, 0],
      [0, 2],
    ]);
    expect(api.imageValuePositions(RGB, RGB[3]![4]!)).toContainEqual([3, 4]);
    expect(
      api.replacePixelValue(
        im,
        [
          [0, 0],
          [1, 2],
        ],
        7
      )
    ).toEqual([
      [7, 5, 1],
      [5, 9, 7],
    ]);
    expect(api.replaceImageValue(im, [0.6, 1.4], 0)).toEqual([
      [1, 5, 1],
      [5, 0, 2],
    ]);
    expect(im[0]).toEqual([1, 5, 1]);
  });

  it('randomImage has the moments of its distribution (1673-49)', () => {
    // Identity: sample mean and variance, within 4 standard errors for 40,000 values.
    const cases = [
      { d: 2, mean: 1, variance: 1 / 3 },
      { d: [-1, 1] as const, mean: 0, variance: 1 / 3 },
      { d: { mean: 3, standardDeviation: 0.5 }, mean: 3, variance: 0.25 },
      { d: { bernoulli: 0.2 }, mean: 0.2, variance: 0.16 },
    ];
    for (const { d, mean, variance } of cases) {
      const im = api.randomImage(d, 200, { seed: 7 }).flat() as number[];
      const m = im.reduce((a, b) => a + b, 0) / im.length;
      expect(im.length).toBe(40000);
      expect(Math.abs(m - mean)).toBeLessThan(4 * Math.sqrt(variance / 40000));
      const s = im.reduce((a, b) => a + (b - m) ** 2, 0) / im.length;
      expect(Math.abs(s / variance - 1)).toBeLessThan(0.05);
    }
    const c = api.randomImage(1, [3, 2], { channels: 3, seed: 1 });
    expect([c.length, c[0]!.length, (c[0]![0] as number[]).length]).toEqual([2, 3, 3]);
    expect(api.randomImage(1, [3, 2], { channels: 3, seed: 1 })).toEqual(c);
  });
});

describe('frames', () => {
  it('imageAssemble joins the tiles of imagePartition (1672-59, 1672-82)', () => {
    expect(api.imageAssemble(api.imagePartition(A, [11, 3]))).toEqual(A);
    expect(api.imageAssemble([[[[1]], [[2], [3]]]], { fit: 'pad' })).toEqual([
      [1, 2],
      [0, 3],
    ]);
  });

  it('sets and removes the alpha channel (1673-67, 1673-53)', () => {
    const rgba = api.setAlphaChannel(RGB, 0.5) as number[][][];
    expect(rgba[1]![1]).toEqual([...RGB[1]![1]!, 0.5]);
    expect(api.removeAlphaChannel(rgba)).toEqual(RGB);
    expect(api.setAlphaChannel([[1, 2]], [[0, 1]])).toEqual([
      [
        [1, 0],
        [2, 1],
      ],
    ]);
    expect(api.removeAlphaChannel([[[1, 0.25]]])).toEqual([[1]]);
    expect(api.removeAlphaChannel([[[1, 0.25]]], 0.2)).toEqual([[0.25 + 0.75 * 0.2]]);
    expect(api.removeAlphaChannel(A)).toEqual(A);
  });

  it('removeBackground clears only the connected background (1673-54)', () => {
    // A ring: its hole has the background colour and stays opaque.
    const ring = grid(7, 7, (r, c) => {
      const d = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      return d === 2 || d === 1 ? 0.1 : 0.9;
    });
    const alpha = (api.removeBackground(ring) as number[][][]).map((row) => row.map((p) => p[1]!));
    expect(alpha).toEqual(
      grid(7, 7, (r, c) => (Math.max(Math.abs(r - 3), Math.abs(c - 3)) <= 2 ? 1 : 0))
    );
  });
});

describe('filters without an engine value', () => {
  it('curvature flow raises x^2 + y^2 by 2 t (1672-25)', () => {
    // Exact solution: circles shrink with speed equal to the curvature, so u + 2 t.
    const u = grid(41, 41, (r, c) => (r - 20) ** 2 + (c - 20) ** 2);
    const v = api.curvatureFlowFilter(u, 1);
    for (const [r, c] of [
      [20, 27],
      [12, 20],
      [26, 13],
    ] as const) {
      expectClose(v[r]![c]! - u[r]![c]!, 2, 1e-9);
    }
  });

  it('imageFilter gives the full neighbourhood matrix (1672-72)', () => {
    const erodeDiagonal = api.imageFilter(
      (m) => m[0]![0]! + 10 * m[1]![1]! + 100 * m[2]![2]!,
      A,
      1
    );
    const p = api.imagePad(A, 1, 'nearest');
    expectClose(
      erodeDiagonal,
      A.map((row, r) => row.map((v, c) => p[r]![c]! + 10 * v + 100 * p[r + 2]![c + 2]!)),
      1e-15
    );
  });

  it('commonestFilter, rangeFilter and others accept lists (1672-19, 1673-50)', () => {
    expect(api.commonestFilter([1, 1, 5, 1, 1])).toEqual([1, 1, 1, 1, 1]);
    expect(api.rangeFilter([1, 4, 2])).toEqual([3, 3, 2]);
  });
});

describe('imageTransformation and imageForwardTransformation (1673-3, 1672-74)', () => {
  it('samples at integer positions exactly', () => {
    const flip = api.imageTransformation(A, ([r, c]) => [8 - r, 10 - c]);
    expect(flip).toEqual([...A].reverse().map((row) => [...row].reverse()));
    const shifted = api.imageTransformation(A, ([r, c]) => [r + 1, c - 2], { padding: -1 });
    expect(shifted).toEqual(grid(9, 11, (r, c) => (r < 8 && c >= 2 ? A[r + 1]![c - 2]! : -1)));
  });

  it('is the inverse of the forward map on a linear image', () => {
    // Bilinear and triangle interpolation both keep an affine function exactly.
    const plane = grid(20, 20, (r, c) => 2 * r - 3 * c + 1);
    const back = api.imageForwardTransformation(plane, ([r, c]) => [0.5 * r + 3, 0.8 * c + 1], {
      background: NaN,
    });
    for (let r = 4; r < 12; r++) {
      for (let c = 2; c < 16; c++) {
        expectClose(back[r]![c], 2 * ((r - 3) / 0.5) - 3 * ((c - 1) / 0.8) + 1, 1e-10);
      }
    }
    expect(back[0]![0]).toBeNaN();
    expect(api.imageForwardTransformation(A, (p) => p)).toEqual(A);
  });
});

describe('inpaint texture synthesis (1673-10)', () => {
  it('restores a periodic texture exactly', () => {
    const texture = grid(24, 24, (r, c) => ((r % 4) * 3 + (c % 3) * 5) / 20);
    const region = grid(24, 24, (r, c) => (r >= 9 && r < 15 && c >= 10 && c < 16 ? 1 : 0));
    const damaged = texture.map((row, r) => row.map((v, c) => (region[r]![c] ? 99 : v)));
    expect(api.inpaint(damaged, region)).toEqual(texture);
  });
});

describe('imageEffect (1672-70)', () => {
  const flat = grid(60, 60, () => 0.5);
  const spread = (im: Grid): number =>
    Math.sqrt(im.flat().reduce((s, v) => s + (v - 0.5) ** 2, 0) / 3600);

  it('gives the closed form of the deterministic effects', () => {
    expect(api.imageEffect([[0.2, 0.5, 0.9]], 'solarization')).toEqual([[0.2, 0.5, 1 - 0.9]]);
    expect(new Set((api.imageEffect(A, 'posterization', { amount: 3 }) as Grid).flat())).toEqual(
      new Set([0, 0.5, 1])
    );
    expect(api.imageEffect(flat, 'charcoal')).toEqual(grid(60, 60, () => 1));
    expect(api.imageEffect(flat, 'embossing')).toEqual(flat);
    const frame = api.imageEffect(flat, 'fadedFrame', { amount: 10 }) as Grid;
    expect(frame[30]![30]).toBe(0.5);
    expect(frame[0]![30]!).toBeGreaterThan(frame[5]![30]!);
    const paint = api.imageEffect([[0, 0, 1, 0, 0]], 'oilPainting', { amount: 2 });
    expect(paint).toEqual([[0, 0, 0, 0, 0]]);
  });

  it('gives noise of the requested strength', () => {
    const noise = api.imageEffect(flat, 'gaussianNoise', { amount: 0.05, seed: 1 }) as Grid;
    expect(Math.abs(spread(noise) / 0.05 - 1)).toBeLessThan(0.06);
    // Shot noise of an 8-bit image: variance = mean / 255 in units of the full scale.
    const shot = api.imageEffect(flat, 'poissonNoise', { seed: 2 }) as Grid;
    expect(Math.abs(spread(shot) / Math.sqrt(0.5 / 255) - 1)).toBeLessThan(0.06);
    const sp = (api.imageEffect(flat, 'saltPepperNoise', { amount: 0.2, seed: 3 }) as Grid).flat();
    const changed = sp.filter((v) => v !== 0.5);
    expect(changed.every((v) => v === 0 || v === 1)).toBe(true);
    expect(Math.abs(changed.length / 3600 - 0.2)).toBeLessThan(0.03);
    const values = new Set(A.flat());
    const jitter = (api.imageEffect(A, 'jitter', { amount: 1, seed: 4 }) as Grid).flat();
    expect(jitter.every((v) => values.has(v))).toBe(true);
  });
});

describe('edge cases', () => {
  it('handles empty images', () => {
    expect(api.blur([])).toEqual([]);
    expect(() => api.imagePartition([], 2)).toThrow(RangeError);
    expect(() => api.pixelValuePositions([], 1)).toThrow(RangeError);
    expect(api.rangeFilter([])).toEqual([]);
  });

  it('keeps NaN local to the window', () => {
    const d = api.imageFilter((m) => m.flat().reduce((a, b) => a + b, 0), [[1, NaN, 1, 1, 1]], 1);
    expect(d).toEqual([[NaN, NaN, NaN, 9, 9]]);
  });

  it('rejects wrong types and ranges', () => {
    expect(() => api.image('x' as never)).toThrow(TypeError);
    expect(() => api.image([[1]], 'half' as never)).toThrow(TypeError);
    expect(() => api.imageAdd(A, [[1]])).toThrow(RangeError);
    expect(() => api.imageClip(A, [2, 1])).toThrow(RangeError);
    expect(() => api.lighter([0.5], 2)).toThrow(RangeError);
    expect(() => api.pixelValue(A, [0, 11])).toThrow(RangeError);
    expect(() => api.pixelValue(A, [0.5, 1])).toThrow(RangeError);
    expect(() => api.imageValue(A, [-1, 0])).toThrow(RangeError);
    expect(() => api.imageTake(A, 10)).toThrow(RangeError);
    expect(() => api.imageResize(A, 0)).toThrow(RangeError);
    expect(() => api.imageResize(A, 3, { resampling: 'cubic' as never })).toThrow(TypeError);
    expect(() => api.imageAssemble([[A, [[1]]]])).toThrow(RangeError);
    expect(() => api.harmonicMeanFilter([[-1]])).toThrow(RangeError);
    expect(() => api.imageDistance(A, [[1]])).toThrow(RangeError);
    expect(() =>
      api.imagePerspectiveTransformation(A, [
        [1, 1],
        [1, 1],
      ])
    ).toThrow(/singular/);
    expect(() => api.inpaint(A, [[1]])).toThrow(RangeError);
    expect(() => api.inpaint([[1]], [[1]])).toThrow(RangeError);
    expect(() => api.imageEffect(A, 'sepia' as never)).toThrow(TypeError);
    expect(() => api.gaborFilter(A, 2, [1] as never)).toThrow();
    expect(() => api.randomImage({ bernoulli: 2 }, 3)).toThrow(RangeError);
  });
});
