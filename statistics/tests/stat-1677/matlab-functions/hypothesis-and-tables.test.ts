/**
 * MATLAB hypothesis tests, `ecdf`, `cluster` and `gmdistribution` of issue #1677 against Octave's
 * statistics package (matlab-1677-ref.m), SciPy, NumPy and mpmath (procedures-1677-ref.py).
 */
import { describe, it, expect } from 'vitest';
import octave from './matlab-1677-octave-ref.json' with { type: 'json' };
import python from './procedures-1677-ref.json' with { type: 'json' };
import {
  ansaribradley,
  barttest,
  chi2gof,
  cluster,
  dwtest,
  ecdf,
  fitdist,
  fitgmdist,
  gmdistribution,
  jbtest,
  linkage,
  normalCDF,
  normalDist,
  pdist,
  ttest,
  ttest2,
  type EcdfFunction,
  type TestTail,
} from '../../../src/analysis.js';
import { expectAllNear, expectNear, meanOf, wrongType } from '../oracle-helpers.js';

describe('ttest and ttest2', () => {
  const { x, y, z } = octave.tdata;

  it.each(octave.ttest.map((c) => [`${c.kind} ${c.tail}`, c] as const))('ttest %s', (_, c) => {
    const options = { alpha: c.alpha, tail: c.tail as TestTail };
    const r = c.kind === 'mean' ? ttest(x, 5, options) : ttest(x, y, options);
    expect(r.h).toBe(c.h === 1);
    expectNear(r.pValue, c.p, 1e-12);
    expectAllNear(r.confidenceInterval, c.ci, 1e-12);
    expectNear(r.statistic, c.t, 1e-13);
    expect(r.degreesOfFreedom).toBe(c.df);
    expectNear(r.standardDeviation, c.sd, 1e-13);
  });

  it.each(octave.ttest2.map((c) => [`${c.vartype} ${c.tail}`, c] as const))('ttest2 %s', (_, c) => {
    const vartype = c.vartype === 'equal' ? 'equal' : 'unequal';
    const r = ttest2(x, z, { tail: c.tail as TestTail, vartype });
    expect(r.h).toBe(c.h === 1);
    expectNear(r.pValue, c.p, 1e-12);
    expectAllNear(r.confidenceInterval, c.ci, 1e-12);
    expectNear(r.statistic, c.t, 1e-12);
    expectNear(r.degreesOfFreedom, c.df, 1e-13);
    expectAllNear(r.standardDeviation, c.sd, 1e-13);
  });

  it('pools by default and leaves out NaN values', () => {
    expect(ttest2([1, 2, 3, 4, 5.5], [2.5, 3.5, 6, 7, 8, 9]).degreesOfFreedom).toBe(9);
    expect(ttest([...x, NaN], 5)).toEqual(ttest(x, 5));
    expect(ttest([1, NaN, 3, 4], [0, 1, NaN, 2]).degreesOfFreedom).toBe(1);
  });

  it('rejects bad input', () => {
    expect(() => ttest([1])).toThrow(RangeError);
    expect(() => ttest([1, 2], [1, 2, 3])).toThrow(RangeError);
    expect(() => ttest([1, 2], 0, { alpha: 1 })).toThrow(RangeError);
    expect(() => ttest([1, 2], 0, { tail: wrongType('greater') })).toThrow(TypeError);
    expect(() => ttest2([1, 2], [1, 2], wrongType({ equalVar: true }))).toThrow(TypeError);
  });
});

describe('ansaribradley', () => {
  const { x, y, cases, ties, large } = python.ansari;

  it.each(cases.map((c) => [c.tail, c] as const))('exact, tail %s', (_, c) => {
    const r = ansaribradley(x, y, { tail: c.tail as TestTail });
    expect(r.statistic).toBe(c.statistic);
    expectNear(r.pValue, c.p, 1e-12);
  });

  it('is exact with ties, and approximate for large samples', () => {
    const r = ansaribradley(ties.x, ties.y);
    expect(r.statistic).toBe(ties.statistic);
    expectNear(r.pValue, ties.both, 1e-12);
    expectNear(ansaribradley(ties.x, ties.y, { tail: 'right' }).pValue, ties.right, 1e-12);
    const big = ansaribradley(large.x, large.y);
    expectNear(big.statistic, large.statistic, 1e-14);
    expectNear(big.pValue, large.p, 1e-10);
  });

  it('a more dispersed first sample rejects to the right', () => {
    const wide = [-9, -7, -5, 5, 7, 9];
    const narrow = [-0.3, -0.2, -0.1, 0.1, 0.2, 0.3];
    expect(ansaribradley(wide, narrow, { tail: 'right' }).h).toBe(true);
    expect(ansaribradley(wide, narrow, { tail: 'left' }).h).toBe(false);
    expect(ansaribradley(wide, narrow).normalized).toBeLessThan(0);
    expect(() => ansaribradley([], [1])).toThrow(RangeError);
  });
});

describe('barttest', () => {
  it('matches Octave', () => {
    const { x, dim, p, chisq } = octave.barttest;
    const r = barttest(x);
    expect(r.dimension).toBe(dim);
    // Octave computes 1 - cdf: its own rounding error is about 1e-16 absolute.
    expectAllNear(r.pValues, p, 1e-9, 'p', 1e-15);
    expectAllNear(r.statistics, chisq, 1e-10);
    expect(r.degreesOfFreedom).toEqual([5, 2]);
  });

  it('gives 0 when all variances can be equal, and rejects a singular covariance', () => {
    const square = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1.1],
    ];
    expect(barttest(square).dimension).toBe(0);
    expect(() =>
      barttest([
        [1, 2],
        [2, 4],
        [3, 6],
      ])
    ).toThrow(RangeError);
    expect(() => barttest([[1], [2]])).toThrow(RangeError);
  });
});

describe('chi2gof', () => {
  const { x, cases } = octave.gof;
  const [byDefault, nbins, edges, counts] = cases;
  const check = (r: ReturnType<typeof chi2gof>, c: (typeof cases)[number]): void => {
    expect(r.h).toBe(c.h === 1);
    expectNear(r.pValue, c.p, 1e-11, 'p');
    expectNear(r.statistic, c.s.chi2stat, 1e-11, 'statistic');
    expect(r.degreesOfFreedom).toBe(c.s.df);
    expectAllNear(r.edges, c.s.edges, 1e-14, 'edges', 1e-15);
    expect(r.observed).toEqual(c.s.O);
    expectAllNear(r.expected, c.s.E, 1e-12, 'expected');
  };

  it('bins against a fitted normal distribution', () => {
    check(chi2gof(x), byDefault);
    check(chi2gof(x, { nbins: 6, emin: 3 }), nbins);
  });

  it('bins with given edges against a given distribution', () => {
    const cut = [7, 9, 10, 11, 12, 14];
    const law = normalDist(10.4, 1.3);
    // Octave counts the two arguments of its cell array as estimated parameters.
    check(chi2gof(x, { edges: cut, cdf: law, nparams: 2 }), edges);
    check(chi2gof(x, { edges: cut, cdf: (v) => law.cdf(v), nparams: 2 }), edges);
    expect(chi2gof(x, { edges: cut, cdf: law }).degreesOfFreedom).toBe(3);
  });

  it('tests counts with frequencies and expected values', () => {
    const r = chi2gof([0, 1, 2, 3, 4, 5], {
      ctrs: [0, 1, 2, 3, 4, 5],
      frequency: [6, 16, 10, 12, 4, 2],
      expected: counts.expected ?? [],
      nparams: 1,
    });
    check(r, counts);
  });

  it('takes the number of parameters from a fitdist result', () => {
    const fit = fitdist(x, 'Normal');
    expectNear(chi2gof(x, { cdf: fit }).pValue, byDefault.p, 1e-11);
  });

  it('rejects conflicting and wrong options', () => {
    expect(() => chi2gof(x, { nbins: 3, edges: [1, 2] })).toThrow(TypeError);
    expect(() => chi2gof(x, { nbins: 3, expected: [1, 2] })).toThrow(RangeError);
    expect(() => chi2gof(x, { edges: [2, 1] })).toThrow(RangeError);
    expect(() => chi2gof([])).toThrow(RangeError);
    expect(chi2gof([1, 2, 3], { nbins: 2 }).pValue).toBeNaN();
  });
});

describe('dwtest', () => {
  it.each(python.durbin.map((c) => [`${c.r.length} residuals`, c] as const))('%s', (_, c) => {
    const right = dwtest(c.r, c.x, { tail: 'right' });
    expectNear(right.statistic, c.d, 1e-12);
    expectNear(right.pValue, c.right, 1e-10, 'exact');
    expectNear(dwtest(c.r, c.x, { tail: 'left' }).pValue, 1 - c.right, 1e-10);
    expectNear(dwtest(c.r, c.x).pValue, 2 * Math.min(c.right, 1 - c.right), 1e-10);
    const normal = dwtest(c.r, c.x, { tail: 'right', method: 'approximate' });
    expectNear(normal.pValue, c.normalRight, 1e-10, 'approximate');
  });

  it('gives the 5 % bound of Savin and White (1977) for 15 observations and one regressor', () => {
    // The lower bound is reached when the regressor is the second eigenvector of the statistic.
    const n = 15;
    const wave = (k: number, i: number): number => Math.cos((Math.PI * k * (i + 0.5)) / n);
    const x = Array.from({ length: n }, (_, i) => [1, wave(1, i)]);
    const eigen = (k: number): number => 2 - 2 * Math.cos((Math.PI * k) / n);
    // Residuals from two eigenvectors, mixed to give the statistic of the table.
    const p = (target: number, regressor: number): number => {
      const design = x.map((_, i) => [1, wave(regressor, i)]);
      const low = regressor === 1 ? 2 : 1;
      const share = (target - eigen(low)) / (eigen(14 - (regressor === 1 ? 0 : 1)) - eigen(low));
      const high = 14 - (regressor === 1 ? 0 : 1);
      const r = design.map(
        (_, i) => Math.sqrt(1 - share) * wave(low, i) + Math.sqrt(share) * wave(high, i)
      );
      const result = dwtest(r, design, { tail: 'right' });
      expectNear(result.statistic, target, 1e-12);
      return result.pValue;
    };
    // dL = 1.077 (regressor = the fastest wave) and dU = 1.361 (the slowest wave).
    expect(Math.abs(p(1.077, 14) - 0.05)).toBeLessThan(2e-4);
    expect(Math.abs(p(1.361, 1) - 0.05)).toBeLessThan(2e-4);
  });

  it('rejects bad input', () => {
    expect(() => dwtest([1, 2, 3], [[1], [1]])).toThrow(RangeError);
    expect(() =>
      dwtest(
        [1, 2, 3, 4],
        [
          [1, 2],
          [1, 2],
          [1, 2],
          [1, 2],
        ]
      )
    ).toThrow(/independent/);
    expect(() => dwtest([1, 2, 3], [[1], [1], [1]], { method: wrongType('pan') })).toThrow(
      TypeError
    );
  });
});

describe('jbtest', () => {
  it.each(python.jarqueBera.map((c) => [`n = ${c.x.length}`, c] as const))(
    'agrees with an independent simulation, %s',
    (_, c) => {
      const r = jbtest(c.x);
      expectNear(r.statistic, c.statistic, 1e-12);
      // Interpolation in the table and simulation noise: measured errors below 1.5 %.
      expectNear(r.pValue, c.p, 0.03, 'p');
      expectNear(r.criticalValue, c.critical, 0.015, 'critical value');
      expect(r.h).toBe(r.pValue <= 0.05);
      const simulated = jbtest(c.x, { mctol: 0.002, seed: 1 });
      expect(Math.abs(simulated.pValue - c.p)).toBeLessThan(0.01);
      expectNear(simulated.criticalValue, c.critical, 0.1);
    }
  );

  it('uses the end of the table, and the chi-square limit for a very large sample', () => {
    expect(jbtest([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, -1, 50]).pValue).toBe(0.001);
    const big = Array.from({ length: 200000 }, (_, i) => (i * 0.6180339887498949) % 1);
    // Limit law at 5 %: 5.991.
    expect(Math.abs(jbtest(big).criticalValue - 5.991)).toBeLessThan(0.02);
    expect(() => jbtest([1, 2, 3])).toThrow(RangeError);
    expect(() => jbtest([1, 2, 3, 4], { alpha: 0.0001 })).toThrow(/mctol/);
  });
});

describe('ecdf with censoring', () => {
  const { t, cens, freq } = octave.ecdfData;

  it.each(
    octave.ecdf.map((c) => [`${c.function}${c.weighted ? ' with frequencies' : ''}`, c] as const)
  )('%s', (_, c) => {
    const r = ecdf(t, {
      censoring: cens,
      function: c.function as EcdfFunction,
      ...(c.weighted ? { frequency: freq } : { alpha: 0.1 }),
    });
    expectAllNear(r.x, c.x, 0);
    expectAllNear(r.y, c.y, 1e-13, 'y', 1e-15);
    expectAllNear(r.lower, c.lo, 1e-12, 'lower', 1e-15);
    expectAllNear(r.upper, c.up, 1e-12, 'upper');
    expect(r.evaluate(8)).toBe(r.y[3]);
    expect(r.evaluate(-1)).toBe(r.y[0]);
  });

  it('keeps its result without options, and checks the options', () => {
    expect(ecdf([1, 2, 3]).y).toEqual([1 / 3, 2 / 3, 1]);
    expect(() => ecdf([1, 2], { censoring: [1] })).toThrow(RangeError);
    expect(() => ecdf([1, 2], { censoring: [2, 0] })).toThrow(RangeError);
    expect(() => ecdf([1, 2], { function: wrongType('hazard') })).toThrow(TypeError);
  });
});

describe('cluster', () => {
  const { points, max3, max, dist, inconsistent } = octave.cluster;
  const Z = linkage(pdist(points), 'average');
  /** Labels renamed in the order of their first use: the numbering is not part of a partition. */
  const partition = (labels: readonly number[]): number[] => {
    const seen = [...new Set(labels)];
    return labels.map((v) => seen.indexOf(v));
  };

  it('cuts a tree as Octave', () => {
    const cut = (options: Parameters<typeof cluster>[1]): number[] =>
      partition(cluster(Z, options as { cutoff: number }) as number[]);
    expect(cut({ maxclust: 3 })).toEqual(partition(max3));
    expect(cut({ cutoff: 1, criterion: 'distance' })).toEqual(partition(dist));
    expect(cut({ cutoff: 0.9, depth: 3 })).toEqual(partition(inconsistent));
    const several = cluster(Z, { maxclust: [2, 4] }) as number[][];
    for (const j of [0, 1]) {
      // Octave joins ties at equal heights apart: compare the number of clusters for 4.
      const mine = partition(several.map((r) => r[j]));
      if (j === 0) expect(mine).toEqual(partition(max.map((r) => r[0])));
      expect(new Set(mine).size).toBeLessThanOrEqual([2, 4][j]);
    }
  });

  it('uses a Gaussian mixture', () => {
    const gm = fitgmdist(points, 3, { seed: 1, regularizationValue: 0.01, replicates: 5 });
    expect(cluster(gm, points).labels).toEqual(gm.cluster(points).labels);
    expect(partition(cluster(gm, points).labels)).toEqual(partition(max3));
  });

  it('rejects bad options', () => {
    expect(() => cluster(Z, {})).toThrow(TypeError);
    expect(() => cluster(Z, { cutoff: 1, maxclust: 2 })).toThrow(TypeError);
    expect(() => cluster(Z, { maxclust: 0 })).toThrow(RangeError);
  });
});

describe('gmdistribution', () => {
  const c = octave.gmm;
  const components = [
    [
      [2, 0.4],
      [0.4, 1],
    ],
    [
      [1, -0.3],
      [-0.3, 0.5],
    ],
    [
      [0.7, 0],
      [0, 1.3],
    ],
  ];
  const gm = gmdistribution(c.mu, { components }, c.p);

  it('evaluates the mixture as Octave', () => {
    expectAllNear(gm.pdf(c.x), c.pdf, 1e-12);
    expectAllNear(gm.posterior(c.x), c.post, 1e-11);
    expectAllNear(gm.mahalanobis(c.x), c.mahal, 1e-12);
    expect(gm.cluster(c.x).labels.map((v) => v + 1)).toEqual(c.cluster);
    // Octave integrates with the tolerance 1e-8; the bivariate function here has error 1e-15.
    expectAllNear(gm.cdf(c.x), c.cdf, 0, 'cdf', 1e-7);
    expectAllNear(gm.mean, [1.2, 0.4], 1e-14);
  });

  it('takes a shared or a diagonal covariance', () => {
    const shared = gmdistribution([[0], [4]], [[1]]);
    expect(shared.sharedCovariance).toBe(true);
    expectNear(shared.cdf([[2]])[0], 0.5, 1e-14);
    expectNear(shared.cov[0][0], 5, 1e-14);
    const diagonal = gmdistribution([[0, 1]], [4, 9]);
    expect(diagonal.covarianceType).toBe('diagonal');
    expectNear(diagonal.cdf([[2, 4]])[0], normalCDF(1, 0, 1) ** 2, 1e-13);
  });

  it('draws from the mixture', () => {
    const { samples, components: which } = gm.random(6000, { seed: 4 });
    c.p.forEach((p, k) => {
      const fraction = which.filter((v) => v === k).length / 6000;
      expect(Math.abs(fraction - p)).toBeLessThan(0.03);
    });
    [0, 1].forEach((j) => {
      const column = samples.map((r) => r[j]);
      const se = Math.sqrt(gm.cov[j][j] / 6000);
      expect(Math.abs(meanOf(column) - gm.mean[j])).toBeLessThan(5 * se);
    });
    const cross = meanOf(samples.map((r) => (r[0] - gm.mean[0]) * (r[1] - gm.mean[1])));
    expect(Math.abs(cross - gm.cov[0][1])).toBeLessThan(0.2);
    expect(gm.random(3, { seed: 4 }).samples).toEqual(samples.slice(0, 3));
  });

  it('rejects bad parameters', () => {
    expect(() => gmdistribution([[0, 1]], [[1]])).toThrow(RangeError);
    expect(() => gmdistribution([[0]], [[-1]])).toThrow(RangeError);
    expect(() => gmdistribution([[0], [1]], [[1]], [1])).toThrow(RangeError);
  });
});
