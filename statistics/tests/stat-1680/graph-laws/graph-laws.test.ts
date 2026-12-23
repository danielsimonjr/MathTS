/**
 * Random graph laws of #1680 and #1681 against `oracle-values/graph-laws-ref.json`, the exact
 * probabilities of small graphs, and the number of points of a point process.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BinomialPointProcess,
  graphPropertyDist,
  InhomogeneousPoissonPointProcess,
  pointCountDist,
  PoissonPointProcess,
  poissonDist,
  priceGraphDist,
  spatialGraphDist,
  ThomasPointProcess,
  uniformGraphDist,
  wattsStrogatzGraphDist,
} from '../../../src/analysis.js';
import { relClose, uniformStream } from '../compare.js';

const reference = JSON.parse(
  readFileSync(new URL('../oracle-values/graph-laws-ref.json', import.meta.url), 'utf8')
) as {
  wattsStrogatz: { args: [number, number, number]; graphs: [number[][], number][] }[];
  price: { args: [number, number, number]; degrees: [number[], number][] };
  spatial: [number, number, number][];
};

/** Name of an undirected graph: its sorted edges. */
const graphKey = (edges: readonly (readonly number[])[]): string =>
  edges
    .map((e) => [...e].sort((a, b) => a - b).join('-'))
    .sort()
    .join(' ');

/** The frequency of an event of the probability `p` is within 4.5 standard errors. */
function frequencyClose(count: number, total: number, p: number, label: string): void {
  const limit = 4.5 * Math.sqrt((p * (1 - p)) / total) + 1 / total;
  expect(Math.abs(count / total - p), `${label}: ${count} of ${total}, p ${p}`).toBeLessThan(limit);
}

function tally(keys: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const k of keys) counts.set(k, (counts.get(k) ?? 0) + 1);
  return counts;
}

describe('uniformGraphDist', () => {
  it('gives every graph the same probability', () => {
    // C(6, 3) = 20 graphs with 3 edges on 4 vertices, and C(6, 2) = 15 directed ones on 3 vertices.
    for (const [law, count] of [
      [uniformGraphDist(4, 3), 20],
      [uniformGraphDist(3, 2, { directed: true }), 15],
    ] as const) {
      const n = 12_000;
      const graphs = law.sampleWith(uniformStream(11), n);
      relClose(law.pmf(graphs[0]), 1 / count, 1e-13, 'pmf');
      const counts = tally(
        graphs.map((g) => (law.directed ? g.map(String).sort().join() : graphKey(g)))
      );
      expect(counts.size).toBe(count);
      for (const [key, c] of counts) frequencyClose(c, n, 1 / count, key);
    }
    const law = uniformGraphDist(4, 3);
    expect(law.pmf([[0, 1]])).toBe(0);
    expect(
      law.pmf([
        [0, 1],
        [1, 0],
        [2, 3],
      ])
    ).toBe(0);
    expect(
      law.pmf([
        [0, 0],
        [1, 0],
        [2, 3],
      ])
    ).toBe(0);
    expect(uniformGraphDist(5, 0).sampleWith(Math.random)).toEqual([]);
    expect(() => uniformGraphDist(3, 4)).toThrow(RangeError);
    expect(() => law.pmf([[0, 4]])).toThrow(RangeError);
  });

  it('draws every pair with the same probability on a large vertex set', () => {
    const [n, m] = [60, 200];
    const degree = new Float64Array(n);
    for (const g of uniformGraphDist(n, m).sampleWith(uniformStream(12), 200)) {
      expect(new Set(g.map(([a, b]) => a * n + b)).size).toBe(m);
      for (const [a, b] of g) {
        expect(a < b && b < n && a >= 0).toBe(true);
        degree[a]++;
        degree[b]++;
      }
    }
    // Mean degree 2 m / n; the variance of a degree is below that mean.
    for (const d of degree)
      expect(Math.abs(d / 200 - 20 / 3)).toBeLessThan(4.5 * Math.sqrt(7 / 200));
  });
});

describe('wattsStrogatzGraphDist', () => {
  it.each(reference.wattsStrogatz)('has the exact probabilities for $args', ({ args, graphs }) => {
    const n = 12_000;
    const counts = tally(
      wattsStrogatzGraphDist(...args)
        .sampleWith(uniformStream(13), n)
        .map(graphKey)
    );
    for (const [edges, p] of graphs) {
      const key = graphKey(edges);
      frequencyClose(counts.get(key) ?? 0, n, p, key);
    }
  });

  it('keeps the number of edges and has no loop or double edge', () => {
    const law = wattsStrogatzGraphDist(20, 0.4, 3);
    for (const g of law.sampleWith(uniformStream(14), 40)) {
      expect(g.length).toBe(law.meanEdgeCount);
      expect(new Set(graphKey(g).split(' ')).size).toBe(60);
      for (const [a, b] of g) expect(a).not.toBe(b);
    }
    expect(() => wattsStrogatzGraphDist(4, 0.5, 2)).toThrow(RangeError);
    expect(() => wattsStrogatzGraphDist(9, 1.5)).toThrow(RangeError);
  });
});

describe('priceGraphDist', () => {
  it('has the exact law of the in-degrees', () => {
    const { args, degrees } = reference.price;
    const n = 12_000;
    const law = priceGraphDist(...args);
    const counts = tally(
      law.sampleWith(uniformStream(15), n).map((edges) => {
        const inside = new Array<number>(args[0]).fill(0);
        for (const [from, to] of edges) {
          expect(from).toBeGreaterThan(to);
          inside[to]++;
        }
        expect(edges.length).toBe(law.meanEdgeCount);
        return inside.join();
      })
    );
    expect(counts.size).toBeLessThanOrEqual(degrees.length);
    for (const [d, p] of degrees) frequencyClose(counts.get(d.join()) ?? 0, n, p, d.join());
  });

  it('checks its arguments', () => {
    expect(priceGraphDist(1, 2, 1).sampleWith(Math.random)).toEqual([]);
    expect(() => priceGraphDist(5, 1, 0)).toThrow(RangeError);
    expect(() => priceGraphDist(5, 1.5, 1)).toThrow(RangeError);
  });
});

describe('spatialGraphDist', () => {
  it('has the edge probability of the integrals', () => {
    // The nested quadratures ask for the relative accuracy 1e-11 at every level.
    for (const [r, d, p] of reference.spatial) {
      relClose(spatialGraphDist(10, r, d).edgeProbability, p, 1e-9, `r ${r}, d ${d}`);
    }
    expect(spatialGraphDist(3, 2, 2).edgeProbability).toBe(1);
  });

  it('joins exactly the pairs within the radius', () => {
    for (const [n, r, d] of [
      [60, 0.15, 2],
      [40, 0.6, 3],
      [30, 0.05, 1],
    ]) {
      const { positions, edges } = spatialGraphDist(n, r, d).sampleWithPositions(uniformStream(16));
      const expected: number[][] = [];
      for (let v = 0; v < n; v++) {
        for (let u = 0; u < v; u++) {
          if (Math.hypot(...positions[u].map((c, i) => c - positions[v][i])) <= r)
            expected.push([u, v]);
        }
      }
      expect(graphKey(edges)).toBe(graphKey(expected));
    }
  });

  it('is a model of graphPropertyDist', () => {
    const law = graphPropertyDist('edgeCount', spatialGraphDist(12, 0.4), { samples: 3000 });
    const mean = 66 * spatialGraphDist(12, 0.4).edgeProbability;
    expect(Math.abs(law.mean - mean)).toBeLessThan((4.5 * law.std) / Math.sqrt(3000));
  });
});

describe('pointCountDist', () => {
  it('is exact for Poisson and binomial processes', () => {
    const law = pointCountDist(PoissonPointProcess(3, 2), [
      [0, 1],
      [0, 2],
    ]);
    expect([law.exact, law.sampleCount, law.mean]).toEqual([true, 0, 6]);
    relClose(law.cdf(4), poissonDist(6).cdf(4), 1e-14, 'cdf');
    // The integral of x y over [0, 1] x [0, 2] is 1.
    const varying = pointCountDist(
      InhomogeneousPoissonPointProcess(([x, y]) => x * y, 2, 2),
      [
        [0, 1],
        [0, 2],
      ]
    );
    relClose(varying.mean, 1, 1e-9, 'mean');
    const binomial = pointCountDist(BinomialPointProcess(10, [[0, 4]]), [[1, 2]]);
    relClose(binomial.pmf(0), 0.75 ** 10, 1e-13, 'binomial');
  });

  it('simulates a cluster process', () => {
    const law = pointCountDist(
      ThomasPointProcess(4, 3, 0.1, 2),
      [
        [0, 1],
        [0, 1],
      ],
      { samples: 600 }
    );
    expect([law.exact, law.sampleCount]).toEqual([false, 600]);
    // The intensity is 4 * 3; clusters make the variance larger than the mean.
    expect(Math.abs(law.mean - 12)).toBeLessThan((4.5 * law.std) / Math.sqrt(600));
    expect(law.variance).toBeGreaterThan(law.mean);
  });
});
