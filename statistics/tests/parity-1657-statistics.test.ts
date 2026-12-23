/**
 * Issue #1657, statistics part. Expected values come from
 * `parity-1657-statistics-oracle/parity-1657-statistics-ref.py` (SciPy, NumPy, networkx).
 */
import { describe, it, expect } from 'vitest';
import {
  NeedlemanWunschSimilarity,
  PointDensityFunction,
  PointStatisticFunction,
  rogersTanimotoDissimilarity,
  rogerstanimoto,
  russellRaoDissimilarity,
  russellrao,
} from '../src/index.js';
import ref from './parity-1657-statistics-oracle/parity-1657-statistics-ref.json';

function closeAll(a: readonly number[], b: readonly number[], tol = 1e-12): void {
  expect(a.length).toBe(b.length);
  b.forEach((x, i) =>
    expect(Math.abs(a[i] - x)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(x)))
  );
}

describe('NeedlemanWunschSimilarity (row 23)', () => {
  it('equals the longest path in the edit graph', () => {
    for (const { a, b, scores, score } of ref.alignment) {
      const opts = { matchScore: scores[0], mismatchScore: scores[1], gapPenalty: scores[2] };
      expect(NeedlemanWunschSimilarity(a, b, opts)).toBe(score);
      // The returned alignment spells both strings and has the stated score.
      const r = NeedlemanWunschSimilarity(a, b, { ...opts, returnAlignment: true });
      expect(r.alignA.filter((x) => x !== null).join('')).toBe(a);
      expect(r.alignB.filter((x) => x !== null).join('')).toBe(b);
      const total = r.alignA.reduce(
        (s: number, x, i) =>
          s +
          (x === null || r.alignB[i] === null
            ? scores[2]
            : x === r.alignB[i]
              ? scores[0]
              : scores[1]),
        0
      );
      expect(total).toBe(score);
    }
  });

  it('accepts lists and validates input', () => {
    expect(NeedlemanWunschSimilarity([1, 2, 3, NaN], [1, 3, NaN])).toBe(2);
    expect(NeedlemanWunschSimilarity('', '')).toBe(0);
    expect(() => NeedlemanWunschSimilarity('a', ['a'] as never)).toThrow(TypeError);
    expect(() => NeedlemanWunschSimilarity(3 as never, 4 as never)).toThrow(TypeError);
    expect(() => NeedlemanWunschSimilarity('a', 'b', { gapPenalty: NaN })).toThrow(RangeError);
    expect(() => NeedlemanWunschSimilarity('a', 'b', { gap: 1 } as never)).toThrow(TypeError);
  });
});

describe('Boolean dissimilarities (rows 79, 82)', () => {
  it('match SciPy under the Wolfram names', () => {
    const { u, v, rogersTanimoto, russellRao } = ref.dissimilarity;
    closeAll(
      [rogersTanimotoDissimilarity(u, v), russellRaoDissimilarity(u, v)],
      [rogersTanimoto, russellRao]
    );
    expect([rogersTanimotoDissimilarity, russellRaoDissimilarity]).toEqual([
      rogerstanimoto,
      russellrao,
    ]);
    expect(() => rogersTanimotoDissimilarity([true], [true, false])).toThrow();
  });
});

describe('PointDensityFunction (row 34)', () => {
  const p = ref.pattern;
  const points = p.points;

  it('matches scipy.stats.gaussian_kde and numpy.histogram2d', () => {
    const f = PointDensityFunction(p.line, { bandwidth: 0.8 });
    closeAll(
      p.lineAt.map((x) => f(x)),
      p.lineDensity
    );
    closeAll(f(p.lineAt.map((x) => [x])), p.lineDensity);
    expect([f.method, f.pointCount, f.dimension]).toEqual(['smooth', 15, 1]);
    const h = PointDensityFunction(points, { method: 'histogram', bins: [4, 3] });
    closeAll([h(p.histAt), h([99, 0])], [p.histDensity, 0]);
    const m = PointDensityFunction(points, {
      method: 'mean',
      bounds: [
        [0, 2],
        [0, 1],
      ],
    });
    expect([m([1, 0.5]), m([3, 0.5])]).toEqual([10, 0]);
  });

  it('validates input', () => {
    const f = PointDensityFunction(points);
    expect(f([NaN, 0])).toBeNaN();
    expect(() => f([1])).toThrow(RangeError);
    expect(() => f('x' as never)).toThrow(TypeError);
    expect(() => PointDensityFunction([])).toThrow(RangeError);
    expect(() => PointDensityFunction([[0, Infinity]])).toThrow(RangeError);
    expect(() => PointDensityFunction(points, { bandwidth: -1 })).toThrow(RangeError);
    expect(() => PointDensityFunction(points, { method: 'mean', bins: 3 })).toThrow(TypeError);
    expect(() => PointDensityFunction(points, { method: 'magic' as never })).toThrow(RangeError);
  });
});

describe('PointStatisticFunction (row 35)', () => {
  const p = ref.pattern;
  const bounds: [number, number][] = [
    [0, 2],
    [0, 1],
  ];

  it('matches direct pair counts', () => {
    const make = (name: Parameters<typeof PointStatisticFunction>[1], opts = {}): number[] =>
      PointStatisticFunction(p.points, name, opts)(p.radii);
    closeAll(make('RipleyK', { bounds }), p.ripleyTranslation);
    closeAll(make('RipleyK', { bounds, correction: 'border' }), p.ripleyBorder);
    closeAll(make('BesagL', { bounds }), p.besag);
    closeAll(make('NearestNeighborG'), p.nearest);
    closeAll(make('EmptySpaceF', { bounds, correction: 'none', gridSize: 10 }), p.empty);
    const g = PointStatisticFunction(p.points, 'PairCorrelationG', { bounds, bandwidth: 0.05 });
    closeAll(g(p.pairAt), p.pair);
    expect(g(0.2)).toBe(g([0.2])[0]);
    expect([g.statistic, g.pointCount, g.dimension]).toEqual(['PairCorrelationG', 20, 2]);
    expect(g([])).toEqual([]);
  });

  it('validates input', () => {
    const g = PointStatisticFunction(p.points, 'NearestNeighborG');
    expect(() => g(-1)).toThrow(RangeError);
    expect(() => g(NaN)).toThrow(RangeError);
    expect(() => g('1' as never)).toThrow(TypeError);
    expect(() => PointStatisticFunction([[0, 0]], 'RipleyK')).toThrow(RangeError);
    expect(() => PointStatisticFunction(p.points, 'Moran' as never)).toThrow(RangeError);
    expect(() => PointStatisticFunction(p.points, 'BesagL', { correction: 'isotropic' })).toThrow(
      RangeError
    );
    expect(() => PointStatisticFunction(p.points, 'NearestNeighborG', { bounds })).toThrow(
      TypeError
    );
    expect(() =>
      PointStatisticFunction(
        [
          [0, 0],
          [1, 0],
        ],
        'RipleyK'
      )
    ).toThrow(RangeError);
  });
});
