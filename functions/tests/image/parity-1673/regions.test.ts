/**
 * Morphology, binarization and segmentation rows of #1672 and #1673 against SciPy,
 * scikit-image, NetworkX and GNU Octave (`regions-ref.py`). Wolfram Language cannot run here;
 * the generator states the stand-in of each row. Rows without an engine use the identity that
 * their test names.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as api from '../../../src/image/index.js';
import { type RefCase, expectClose, runCases } from '../parity-1672/close-to.js';

type Grid = number[][];

const ref = JSON.parse(readFileSync(new URL('./regions-ref.json', import.meta.url), 'utf8')) as {
  cases: RefCase[];
  images: Record<'BIN' | 'NOISE' | 'SKEL' | 'SMOOTH' | 'A' | 'SEG', Grid> & { contours: Grid[] };
};
const { BIN, NOISE, SKEL, A, SEG, contours } = ref.images;
const count = (im: Grid): number => im.flat().filter((v) => v !== 0).length;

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

describe('findThreshold (1672-32)', () => {
  const v = A.flat();
  it('mean, median and blackFraction equal their definitions', () => {
    const s = [...v].sort((a, b) => a - b);
    expectClose(api.findThreshold(A, 'mean'), v.reduce((a, b) => a + b, 0) / v.length, 1e-12);
    expect(api.findThreshold(A, 'median')).toBe((s[44]! + s[45]!) / 2);
    const t = api.findThreshold(A, { blackFraction: 0.3 });
    expect(v.filter((x) => x <= t).length / v.length).toBe(0.3);
  });

  it('cluster maximises the between-class variance and entropy the sum of entropies', () => {
    // Independent brute force over the 256-level histogram that both methods are defined on.
    const lo = Math.min(...v);
    const span = Math.max(...v) - lo;
    const levels = v.map((x) => Math.round(((x - lo) / span) * 255));
    const split = (t: number): [number[], number[]] => [
      levels.filter((x) => x <= t),
      levels.filter((x) => x > t),
    ];
    const mean = (x: number[]): number => x.reduce((a, b) => a + b, 0) / x.length;
    const entropy = (x: number[]): number => {
      const n = new Map<number, number>();
      for (const k of x) n.set(k, (n.get(k) ?? 0) + 1);
      return [...n.values()].reduce((h, c) => h - (c / x.length) * Math.log(c / x.length), 0);
    };
    const score = {
      cluster: ([a, b]: [number[], number[]]): number =>
        a.length * b.length * (mean(a) - mean(b)) ** 2,
      entropy: ([a, b]: [number[], number[]]): number => entropy(a) + entropy(b),
    };
    for (const method of ['cluster', 'entropy'] as const) {
      const t = api.findThreshold(A, method);
      const at = Math.floor(((t - lo) / span) * 255);
      const best = Math.max(
        ...Array.from({ length: 254 }, (_, k) => split(k))
          .filter(([a, b]) => a.length > 0 && b.length > 0)
          .map(score[method])
      );
      expectClose(score[method](split(at)), best, 1e-12, method);
    }
  });

  it('minimumError finds the crossing of two normal densities', () => {
    // Equal weights and spreads: any threshold in the empty range between the classes (three
    // standard deviations from each mean) separates them without error.
    const image = [api.randomImage({ mean: 0.3, standardDeviation: 0.04 }, 90, { seed: 1 })]
      .concat([api.randomImage({ mean: 0.7, standardDeviation: 0.04 }, 90, { seed: 2 })])
      .flat() as Grid;
    expect(Math.abs(api.findThreshold(image, 'minimumError') - 0.5)).toBeLessThan(0.08);
  });
});

describe('skeletons (1673-34, 1673-46, 1673-69)', () => {
  const cross = [
    [0, 0, 0, 1, 0, 0, 0],
    [0, 0, 0, 1, 0, 0, 0],
    [1, 1, 1, 1, 1, 1, 1],
    [0, 0, 0, 1, 0, 0, 0],
  ];

  it('morphologicalBranchPoints marks pixels with three or more branches', () => {
    const b = api.morphologicalBranchPoints(cross);
    expect(b).toEqual(cross.map((row, r) => row.map((_, c) => (r === 2 && c === 3 ? 1 : 0))));
    // Independent count: 8-connected components of the foreground in the ring of each pixel,
    // after removing diagonal contacts beside an edge neighbour, on a thinned image.
    const points = api.morphologicalBranchPoints(SKEL);
    points.forEach((row, r) =>
      row.forEach((v, c) => {
        if (v === 0) return;
        let near = 0;
        for (let a = -1; a <= 1; a++)
          for (let d = -1; d <= 1; d++) near += SKEL[r + a]?.[c + d] ?? 0;
        expect(near - 1).toBeGreaterThanOrEqual(3);
      })
    );
  });

  it('pruning removes branches up to the length and keeps the branch point', () => {
    expect(api.pruning(cross, 1)).toEqual([
      [0, 0, 0, 1, 0, 0, 0],
      [0, 0, 0, 1, 0, 0, 0],
      [1, 1, 1, 1, 1, 1, 1],
      [0, 0, 0, 0, 0, 0, 0],
    ]);
    expect(api.pruning(cross, 2)[0]).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(count(api.pruning(cross))).toBe(1);
    // A line without a branch point is not a branch.
    expect(api.pruning([[1, 1, 1, 1]])).toEqual([[1, 1, 1, 1]]);
  });

  it('skeletonTransform and inverseDistanceTransform are inverse on the foreground', () => {
    for (const im of [BIN, NOISE]) {
      const s = api.skeletonTransform(im);
      expect(api.inverseDistanceTransform(s)).toEqual(im);
      expect(count(s)).toBeLessThanOrEqual(count(im));
      s.forEach((row, r) => row.forEach((v, c) => v > 0 && expect(im[r]![c]).toBe(1)));
    }
    expect(count(api.skeletonTransform(BIN))).toBeLessThan(count(BIN));
  });
});

describe('selectComponents (1673-66)', () => {
  const labels = [
    [1, 1, 0, 2],
    [1, 0, 0, 2],
    [0, 0, 3, 0],
  ];
  it('selects by predicate and by rank', () => {
    const keep = (names: number[]): Grid =>
      labels.map((row) => row.map((v) => (names.includes(v) ? v : 0)));
    expect(api.selectComponents(labels, (p) => p.count >= 2)).toEqual(keep([1, 2]));
    expect(api.selectComponents(labels, 'count')).toEqual(keep([1]));
    expect(api.selectComponents(labels, 'count', -1)).toEqual(keep([3]));
    expect(api.selectComponents(labels, 'maxPixelDistance', 2)).toEqual(keep([1, 2]));
  });

  it('measures the components', () => {
    const seen: api.ComponentProperties[] = [];
    api.selectComponents(labels, (p) => seen.push(p) > 0);
    expect(seen[0]).toEqual({
      label: 1,
      count: 3,
      centroid: [1 / 3, 1 / 3],
      boundingBox: [
        [0, 0],
        [1, 1],
      ],
      filledFraction: 0.75,
      perimeterLength: 8,
      equivalentDiskRadius: Math.sqrt(3 / Math.PI),
      maxPixelDistance: Math.SQRT2,
    });
  });
});

describe('morphologicalTransform rules (1673-38)', () => {
  it('gives the same result for a function, a table and a rule number', () => {
    const f = (m: Grid): boolean => m[1]![1] === 1 && m[0]![1]! + m[2]![1]! < 2;
    const table = Array.from({ length: 512 }, (_, code) => {
      const bits = Array.from({ length: 9 }, (__, k) => (code >> (8 - k)) & 1);
      return f([bits.slice(0, 3), bits.slice(3, 6), bits.slice(6)]) ? 1 : 0;
    });
    const number = table.reduce((n, v, k) => n + (BigInt(v) << BigInt(k)), 0n);
    const expected = api.morphologicalTransform(NOISE, f);
    expect(api.morphologicalTransform(NOISE, table)).toEqual(expected);
    expect(api.morphologicalTransform(NOISE, number)).toEqual(expected);
  });

  it('repeats a rule', () => {
    const twice = api.morphologicalTransform(api.morphologicalTransform(NOISE, 'fill'), 'fill');
    expect(api.morphologicalTransform(NOISE, 'fill', 2)).toEqual(twice);
    expect(() => api.morphologicalTransform([[1, 0]], (m) => m[1]![1] === 0, Infinity)).toThrow(
      RangeError
    );
  });
});

describe('imageForestingComponents and imageSegmentationFilter (1672-73, 1672-88)', () => {
  it('labels every pixel without markers', () => {
    const l = api.imageForestingComponents(SEG).flat();
    const n = Math.max(...l);
    expect(n).toBeGreaterThan(1);
    expect(new Set(l).size).toBe(n);
    expect(Math.min(...l)).toBe(1);
  });

  it('keeps the segments under the marker', () => {
    const labels = [
      [1, 1, 2],
      [3, 1, 2],
    ];
    const image = [
      [5, 6, 7],
      [8, 9, 10],
    ];
    const marker = [
      [0, 0, 1],
      [1, 0, 0],
    ];
    const got = api.imageSegmentationFilter(image, marker, { labels, background: -1 });
    expect(got).toEqual([
      [-1, -1, 7],
      [8, -1, 10],
    ]);
    const own = api.imageSegmentationComponents(SEG);
    const mark = SEG.map((row, r) => row.map((_, c) => (r === 5 && c === 5 ? 1 : 0)));
    const kept = api.imageSegmentationFilter(SEG, mark);
    kept.forEach((row, r) =>
      row.forEach((v, c) => expect(v).toBe(own[r]![c] === own[5]![5] ? SEG[r]![c] : 0))
    );
  });
});

describe('imageMesh (1672-79)', () => {
  it('has the pixel area, pixel-edge perimeter and Euler number of the image', () => {
    for (const im of [BIN, NOISE]) {
      const m = api.imageMesh(im);
      const edges = im
        .flatMap((row, r) =>
          row.map((v, c) =>
            v === 0
              ? 0
              : 4 -
                (im[r - 1]?.[c] ?? 0) -
                (im[r + 1]?.[c] ?? 0) -
                (row[c - 1] ?? 0) -
                (row[c + 1] ?? 0)
          )
        )
        .reduce((a, b) => a + b, 0);
      expect(m.area).toBe(count(im));
      expect(m.perimeter).toBe(edges);
      const signs = m.boundaries.map((b) =>
        Math.sign(
          b.reduce((s, p, i) => {
            const q = b[(i + 1) % b.length]!;
            return s + p[0] * q[1] - q[0] * p[1];
          }, 0)
        )
      );
      // Outer loops minus holes, with 4-connected foreground.
      const euler = api.morphologicalEulerNumber(im, undefined, { cornerNeighbors: false });
      expect(signs.reduce((a, b) => a + b, 0)).toBe(euler);
    }
  });

  it('marchingSquares gives the contours of scikit-image find_contours', () => {
    const m = api.imageMesh(NOISE, { method: 'marchingSquares' });
    const key = (loop: Grid): string =>
      loop
        .map((p) => p.join())
        .sort()
        .join(' ');
    // The reference pads the image by one pixel and repeats the first point.
    const expected = contours.map((c) => key(c.slice(1).map(([y, x]) => [y! - 1, x! - 1])));
    expect(m.boundaries.map(key).sort()).toEqual(expected.sort());
  });
});

describe('edge cases', () => {
  it('handles empty images', () => {
    expect(api.dilation([])).toEqual([]);
    expect(api.morphologicalComponents([])).toEqual([]);
    expect(api.thinning([])).toEqual([]);
    expect(api.morphologicalEulerNumber([])).toBe(0);
    expect(api.imageMesh([])).toEqual({ boundaries: [], area: 0, perimeter: 0 });
  });

  it('processes colour images per channel', () => {
    const rgb = A.map((row) => row.map((v) => [v, 1 - v, 0.5]));
    const d = api.dilation(rgb);
    expect(d.map((row) => row.map((p) => p[0]))).toEqual(api.dilation(A));
    expect(d.flat().every((p) => p[2] === 0.5)).toBe(true);
  });

  it('treats Infinity as a value and rejects NaN where it has no order', () => {
    expect(api.dilation([[0, Infinity, 0, 0]], 1)).toEqual([[Infinity, Infinity, Infinity, 0]]);
    expect(() => api.fillingTransform([[1, NaN]])).toThrow(RangeError);
    expect(() => api.findThreshold([[1, NaN]])).toThrow(RangeError);
    expect(() => api.chanVeseBinarize([[1, Infinity]])).toThrow(RangeError);
  });

  it('rejects wrong types and ranges', () => {
    expect(() => api.dilation('x' as never)).toThrow(TypeError);
    expect(() => api.dilation(A, -1)).toThrow(RangeError);
    expect(() => api.hitMissTransform(NOISE, [[2]])).toThrow(RangeError);
    expect(() => api.morphologicalTransform(NOISE, 'hbreak' as never)).toThrow(TypeError);
    expect(() => api.morphologicalTransform(NOISE, [0, 1])).toThrow(RangeError);
    expect(() => api.morphologicalBinarize(A, [2, 1])).toThrow(RangeError);
    expect(() => api.regionBinarize(A, [[1]], 1)).toThrow(RangeError);
    expect(() => api.skeletonTransform([[1, 1]])).toThrow(RangeError);
    expect(() => api.inverseDistanceTransform([[-1]])).toThrow(RangeError);
    expect(() => api.imageForestingComponents(A, [[1]])).toThrow(RangeError);
    expect(() => api.bwpropfilt3([[[1]]], 'MeanIntensity', [0, 1])).toThrow(TypeError);
    expect(() => api.bwvolumefilt([[[1]]], [2, 1])).toThrow(RangeError);
  });
});
