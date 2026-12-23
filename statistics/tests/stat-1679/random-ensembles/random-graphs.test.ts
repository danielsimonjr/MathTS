/**
 * Random graphs of issue #1679 against a complete enumeration (graph-1679-ref.py).
 */
import { describe, it, expect } from 'vitest';
import oracle from './graph-1679-ref.json' with { type: 'json' };
import {
  barabasiAlbertGraphDist,
  bernoulliGraphDist,
  degreeGraphDist,
  type GraphDistribution,
  type VertexPair,
  graphPropertyDist,
} from '../../../src/analysis.js';
import { expectNear, meanOf, uniformStream, wrongType } from '../../stat-1677/oracle-helpers.js';

const keyOf = (edges: readonly VertexPair[]): string =>
  edges
    .map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`))
    .sort()
    .join(' ');

/** Frequencies of the graphs in a sample. */
function frequencies(d: GraphDistribution, n: number, seed: number): Map<string, number> {
  const seen = new Map<string, number>();
  for (const g of d.sampleWith(uniformStream(seed), n)) {
    seen.set(keyOf(g), (seen.get(keyOf(g)) ?? 0) + 1 / n);
  }
  return seen;
}

describe('bernoulliGraphDist', () => {
  it('has the probability of a labelled graph', () => {
    const d = bernoulliGraphDist(4, 0.3);
    expectNear(
      d.pmf([
        [0, 1],
        [3, 2],
      ]),
      0.3 ** 2 * 0.7 ** 4,
      1e-15
    );
    expectNear(d.meanEdgeCount, 1.8, 1e-15);
    expect(
      d.pmf([
        [0, 1],
        [1, 0],
      ])
    ).toBe(0);
    expect(d.pmf([[2, 2]])).toBe(0);
    expect(bernoulliGraphDist(3, 0).pmf([])).toBe(1);
    expect(bernoulliGraphDist(3, 1).pmf([])).toBe(0);
    expect(bernoulliGraphDist(3, 1).sampleWith(uniformStream(1))).toHaveLength(3);
    expect(bernoulliGraphDist(3, 0).sampleWith(uniformStream(1))).toEqual([]);
    expect(bernoulliGraphDist(1, 0.5).sampleWith(uniformStream(1))).toEqual([]);
  });

  it('draws each graph with its probability', () => {
    const d = bernoulliGraphDist(3, 0.4);
    const n = 20000;
    const seen = frequencies(d, n, 21);
    expect(seen.size).toBe(8);
    for (const [key, share] of seen) {
      const m = key === '' ? 0 : key.split(' ').length;
      expect(Math.abs(share - 0.4 ** m * 0.6 ** (3 - m))).toBeLessThan(2.5 / Math.sqrt(n));
    }
    // A large sparse graph takes time in proportion to its edges.
    const sparse = bernoulliGraphDist(200_000, 1e-5).sampleWith(uniformStream(3));
    expect(Math.abs(sparse.length - 199_999)).toBeLessThan(5 * Math.sqrt(199_999));
    expect(sparse.every(([a, b]) => a < b && b < 200_000)).toBe(true);
  });

  it('is a model for graphPropertyDist', () => {
    const edges = graphPropertyDist('edgeCount', bernoulliGraphDist(4, 0.5), {
      samples: 4000,
      seed: 1,
    });
    expect(Math.abs(edges.mean - 3)).toBeLessThan(0.1);
  });
});

describe('barabasiAlbertGraphDist', () => {
  it.each(oracle.attachment.map((c) => [c.n, c.k, c] as const))(
    '%d vertices, k = %d',
    (n, k, c) => {
      const d = barabasiAlbertGraphDist(n, k);
      let total = 0;
      for (const { edges, p } of c.graphs) {
        expectNear(d.pmf(edges as [number, number][]), p, 1e-13);
        total += d.pmf(edges as [number, number][]);
        expect(d.meanEdgeCount).toBe(edges.length);
      }
      expectNear(total, 1, 1e-13);
      const draws = 5000;
      const seen = frequencies(d, draws, 33);
      for (const { edges, p } of c.graphs) {
        const share = seen.get(keyOf(edges as [number, number][])) ?? 0;
        expect(Math.abs(share - p)).toBeLessThan(5 * Math.sqrt((p * (1 - p)) / draws) + 1e-12);
      }
      expect(seen.size).toBeLessThanOrEqual(c.graphs.length);
    }
  );

  it('gives 0 to other graphs and checks its arguments', () => {
    const d = barabasiAlbertGraphDist(4, 1);
    expect(
      d.pmf([
        [0, 1],
        [1, 2],
        [0, 2],
      ])
    ).toBe(0);
    expect(
      d.pmf([
        [0, 1],
        [1, 2],
        [0, 3],
        [1, 3],
      ])
    ).toBe(0);
    expect(() => barabasiAlbertGraphDist(2, 1)).toThrow(RangeError);
    expect(() => barabasiAlbertGraphDist(5, 0)).toThrow(RangeError);
    expect(() => barabasiAlbertGraphDist(wrongType([5, 5]), 1)).toThrow(TypeError);
  });

  it('has the power law of large networks', () => {
    const n = 20000;
    const degree = new Array<number>(n).fill(0);
    for (const e of barabasiAlbertGraphDist(n, 2).sampleWith(uniformStream(4))) {
      for (const v of e) degree[v]++;
    }
    // P(degree = 2) tends to 2 / (k + 2) = 1/2 for k = 2 (Bollobas et al., 2001).
    expect(Math.abs(meanOf(degree.map((v) => (v === 2 ? 1 : 0))) - 0.5)).toBeLessThan(0.02);
  });
});

describe('degreeGraphDist', () => {
  it('counts the graphs with given degrees', () => {
    for (const { degrees, count } of oracle.degrees) {
      const d = degreeGraphDist(degrees);
      const g = d.sampleWith(uniformStream(5));
      expectNear(d.pmf(g), 1 / count, 1e-14, String(degrees));
      expect(d.meanEdgeCount).toBe(g.length);
    }
    // 11,180,820 labelled cubic graphs on 10 vertices (OEIS A002829).
    const cubic = degreeGraphDist(new Array<number>(10).fill(3));
    expectNear(cubic.pmf(cubic.sampleWith(uniformStream(6))), 1 / 11180820, 1e-14);
  });

  it('accepts exactly the graphical sequences', () => {
    const graphical = new Set(oracle.graphical4.map(String));
    for (let i = 0; i < 256; i++) {
      const degrees = [i & 3, (i >> 2) & 3, (i >> 4) & 3, (i >> 6) & 3];
      if (graphical.has(String(degrees))) expect(degreeGraphDist(degrees).vertices).toBe(4);
      else expect(() => degreeGraphDist(degrees), String(degrees)).toThrow(RangeError);
    }
  });

  it('draws uniformly', () => {
    const d = degreeGraphDist([2, 2, 2, 1, 1]);
    const n = 6000;
    const seen = frequencies(d, n, 7);
    const p = d.pmf(d.sampleWith(uniformStream(8)));
    expect(seen.size).toBe(Math.round(1 / p));
    for (const share of seen.values()) {
      expect(Math.abs(share - p)).toBeLessThan(5 * Math.sqrt(p / n));
    }
  });

  it('draws dense graphs with edge switches', () => {
    // The complement of a perfect matching on 12 vertices: a random pairing is almost never simple.
    const degrees = new Array<number>(12).fill(10);
    const g = degreeGraphDist(degrees).sampleWith(uniformStream(9));
    const degree = new Array<number>(12).fill(0);
    for (const [a, b] of g) {
      expect(a).not.toBe(b);
      degree[a]++;
      degree[b]++;
    }
    expect(degree).toEqual(degrees);
    expect(new Set(keyOf(g).split(' ')).size).toBe(60);
  });

  it('checks its arguments', () => {
    expect(degreeGraphDist([0, 0]).pmf([])).toBe(1);
    expect(degreeGraphDist([1, 1]).pmf([])).toBe(0);
    expect(() => degreeGraphDist([])).toThrow(RangeError);
    expect(() => degreeGraphDist([1.5, 1])).toThrow(RangeError);
    expect(() => degreeGraphDist(wrongType('11'))).toThrow(TypeError);
    expect(() => degreeGraphDist([1, 1]).pmf([[0, 2]])).toThrow(RangeError);
    expect(() => degreeGraphDist([1, 1]).pmf(wrongType([[0]]))).toThrow(TypeError);
  });
});
