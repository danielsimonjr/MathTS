import { describe, it, expect } from 'vitest';
import {
  alphaFiltration,
  persistenceBarcode,
  diagramBottleneckDistance as bottleneck,
  diagramWassersteinDistance as wasserstein,
} from '../src/index.js';

describe('GUDHI 3.13.0 AlphaComplex squared radii', () => {
  it('matches a cocircular square independently of the chosen diagonal', () => {
    const f = alphaFiltration([
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]);
    expect(f.map((x) => x.value)).toEqual([0, 0, 0, 0, 0.25, 0.25, 0.25, 0.25, 0.5, 0.5, 0.5]);
    expect(persistenceBarcode(f, 3).filter((x) => x.dimension === 1)).toEqual([
      { dimension: 1, birth: 0.25, death: 0.5 },
    ]);
  });
  it('inherits coface radii for non-Gabriel edges', () => {
    expect(
      alphaFiltration([
        [0, 0],
        [3, 0],
        [1, 1],
      ]).map((x) => x.value)
    ).toEqual([0, 0, 0, 0.5, 1.25, 2.5, 2.5]);
    const bars = persistenceBarcode(
      alphaFiltration([
        [0, 0],
        [2, 0],
        [2, 3],
        [0, 2],
        [0.7, 1.2],
      ]),
      3
    ).filter((x) => x.dimension === 1);
    expect(bars.map((x) => x.birth)).toEqual([1, 1.25]);
    expect(bars[0].death).toBeCloseTo(1.048767361111111, 13);
    expect(bars[1].death).toBeCloseTo(1.3163752362948962, 13);
  });
  it('uses adjacent vertices on a line and handles small clouds', () => {
    expect(alphaFiltration([])).toEqual([]);
    expect(alphaFiltration([[2, 3]])).toEqual([{ face: [0], value: 0 }]);
    expect(
      alphaFiltration([
        [0, 3],
        [0, 0],
        [0, 1],
      ]).slice(3)
    ).toEqual([
      { face: [1, 2], value: 0.25 },
      { face: [0, 2], value: 1 },
    ]);
    expect(
      alphaFiltration([
        [3, 0],
        [0, 0],
      ])[2].value
    ).toBe(2.25);
  });
  it('fails explicitly when no reliable planar triangulation is available', () => {
    expect(() =>
      alphaFiltration([
        [0, 0],
        [0, 0],
      ])
    ).toThrow();
    expect(() =>
      alphaFiltration([
        [0, 0],
        [1, 2, 3],
      ])
    ).toThrow();
    expect(() =>
      alphaFiltration([
        [0, 0],
        [1e300, 0],
      ])
    ).toThrow();
    expect(() =>
      alphaFiltration([
        [0, 0],
        [1e-300, 0],
        [1, 0],
      ])
    ).toThrow();
    expect(() =>
      alphaFiltration([
        [0, 0],
        [0.5, 0.001],
        [1, 0],
      ])
    ).toThrow(/Delaunay/);
  });
});

describe('max-norm persistence diagram distances', () => {
  const bar = (birth: number, death: number, dimension = 0) => ({ birth, death, dimension });
  const a = [bar(0, 4), bar(1, 2), bar(2, 3), bar(0, 2)],
    b = [bar(1, 4), bar(3, 7)];
  it('matches GUDHI 3.13.0 bottleneck_distance and wasserstein_distance', () => {
    expect(bottleneck(a, b)).toBe(2);
    expect(wasserstein(a, b, 1)).toBe(5);
    expect(wasserstein(a, b)).toBeCloseTo(2.5495097567963922, 13);
    expect(wasserstein(a, b, 3)).toBeCloseTo(2.172240742884306, 13);
    expect(wasserstein(b, a)).toBeCloseTo(wasserstein(a, b), 13);
  });
  it('includes multiplicity, diagonal projections and essential classes by degree', () => {
    for (const distance of [bottleneck, wasserstein]) {
      expect(distance([], [])).toBe(0);
      expect(distance(a, a)).toBe(0);
      expect(distance([bar(0, 4)], [])).toBe(2);
      expect(distance([bar(0, 4), bar(0, 4)], [bar(0, 4)])).toBe(2);
      expect(distance([bar(1, Infinity)], [bar(-1, Infinity)])).toBe(2);
      expect(distance([bar(1, Infinity)], [bar(1, Infinity, 1)])).toBe(Infinity);
      expect(distance([bar(1, Infinity)], [])).toBe(Infinity);
    }
    expect(wasserstein([bar(0, 4)], [bar(0, 4, 1)], 1)).toBe(4);
    expect(wasserstein([bar(-1e300, 1e300)], [], 16)).toBe(1e300);
  });
  it('rejects empty intervals, invalid orders and oversize diagrams', () => {
    expect(() => wasserstein([], [], 0)).toThrow();
    expect(() => bottleneck([bar(1, 1)], [])).toThrow();
    expect(() => bottleneck(Array(129).fill(bar(0, 1)), [])).toThrow();
  });
});
