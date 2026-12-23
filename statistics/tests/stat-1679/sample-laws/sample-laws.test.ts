/**
 * Data distributions, categorical laws and two multivariate laws of issue #1679
 * (sample-1679-ref.py), and the names of the new families.
 */
import { describe, it, expect } from 'vitest';
import { DomainError } from '@danielsimonjr/mathts-core';
import oracle from './sample-1679-ref.json' with { type: 'json' };
import {
  binormalDist,
  categoricalDist,
  cdf,
  dataDist,
  dirichletMultinomialDist,
  distributionByName,
  distributionNames,
  empiricalDist,
  histogramDist,
  icdf,
  jointCategoricalDist,
  kernelMixtureDist,
  normalDist,
  pdf,
  smoothKernelDistribution,
} from '../../../src/analysis.js';
import { EXTENDED_FAMILIES } from '../../../src/named-distributions/extended-family-names.js';
import {
  expectAllNear,
  expectNear,
  ksBound,
  ksDistance,
  meanOf,
  uniformStream,
  wrongType,
} from '../../stat-1677/oracle-helpers.js';

const { data } = oracle;

describe('histogramDist', () => {
  it.each(oracle.histograms.map((c, i) => [i, c] as const))('case %i', (_, c) => {
    const d = histogramDist(data, { bins: c.edges, weights: c.weights ?? undefined });
    expectAllNear(d.probabilities, c.probabilities, 1e-15);
    expect(d.edges).toEqual(c.edges);
    expectAllNear(c.x.map(d.pdf), c.pdf, 1e-14, 'pdf');
    expectAllNear(c.x.map(d.cdf), c.cdf, 1e-14, 'cdf');
    expectAllNear(
      c.p.map((p) => d.quantile(p)),
      c.quantile,
      1e-14,
      'quantile'
    );
    expectNear(d.mean, c.mean, 1e-14, 'mean');
    expectNear(d.variance, c.variance, 1e-13, 'variance');
    expect(d.support()).toEqual([c.edges[0], c.edges[c.edges.length - 1]]);
    const uniform = uniformStream(1);
    const sample = Array.from({ length: 2000 }, () => Number(d.sampleWith?.(uniform)));
    expect(ksDistance(sample, d.cdf)).toBeLessThan(ksBound(2000));
  });

  it('takes bins in every form', () => {
    expect(histogramDist([0, 1, 4], { bins: 2 }).edges).toHaveLength(3);
    expect(histogramDist([0.5, 1, 4], { bins: { width: 2 } }).edges).toEqual([0, 2, 4, 6]);
    expect(histogramDist([0.5, 1, 4], { bins: { width: 2, min: -1, max: 5 } }).edges).toEqual([
      -1, 1, 3, 5,
    ]);
    expect(histogramDist(data).edges.length).toBeGreaterThan(2);
    for (const bins of ['scott', 'fd', 'sturges', 'sqrt'] as const) {
      const d = histogramDist(data, { bins });
      expect(d.edges[0]).toBeLessThanOrEqual(0.7);
      expect(d.edges[d.edges.length - 1]).toBeGreaterThanOrEqual(9);
    }
    expect(histogramDist([3]).cdf(100)).toBe(1);
  });

  it('checks its arguments', () => {
    expect(() => histogramDist([])).toThrow(RangeError);
    expect(() => histogramDist([1, NaN])).toThrow(RangeError);
    expect(() => histogramDist(wrongType('123'))).toThrow(TypeError);
    expect(() => histogramDist([1, 2], { bins: 0 })).toThrow(RangeError);
    expect(() => histogramDist([1, 2], { bins: [2, 1] })).toThrow(RangeError);
    expect(() => histogramDist([1, 2], { bins: [5, 6] })).toThrow(RangeError);
    expect(() => histogramDist([1, 2], { bins: { width: -1 } })).toThrow(RangeError);
    expect(() => histogramDist([1, 2], { bins: wrongType('knuth') })).toThrow(TypeError);
    expect(() => histogramDist([1, 2], wrongType({ nbins: 3 }))).toThrow(TypeError);
    expect(() => histogramDist([1, 2], { weights: [1] })).toThrow(RangeError);
  });
});

describe('dataDist', () => {
  it('has the four representations', () => {
    const x = oracle.x;
    const same = [
      [dataDist('empirical', data), empiricalDist(data)],
      [dataDist('histogram', data, { bins: 4 }), histogramDist(data, { bins: 4 })],
      [dataDist('smoothKernel', data), smoothKernelDistribution(data)],
      [dataDist('kernelMixture', data), kernelMixtureDist(data)],
    ] as const;
    expect(same.map(([d]) => d.representation)).toEqual([
      'empirical',
      'histogram',
      'smoothKernel',
      'kernelMixture',
    ]);
    for (const [actual, wanted] of same) {
      expect(actual.sampleSize).toBe(10);
      expect(x.map(actual.cdf)).toEqual(x.map(wanted.cdf));
      expect(x.map(actual.pdf)).toEqual(x.map(wanted.pdf));
    }
    // Scott's rule for a Gaussian kernel, as in scipy.stats.gaussian_kde.
    const mean = meanOf(data);
    const sd = Math.sqrt(data.reduce((acc, v) => acc + (v - mean) ** 2, 0) / 9);
    const kernel = dataDist('kernelMixture', data, { bandwidth: sd * 10 ** (-1 / 5) });
    expectAllNear(x.map(kernel.pdf), oracle.kernelDensity, 1e-12, 'kernel density');
  });

  it('checks its arguments', () => {
    expect(() => dataDist(wrongType('spline'), data)).toThrow(TypeError);
    expect(() => dataDist('empirical', [])).toThrow(RangeError);
    expect(() => dataDist('histogram', data, wrongType({ width: 1 }))).toThrow(TypeError);
  });
});

describe('categorical laws', () => {
  it('has the probabilities of the labels', () => {
    const red = { name: 'red' };
    const d = categoricalDist([red, 7, 'blue', null], [1, 0, 2, 5]);
    expect([red, 7, 'blue', null].map(d.pmf)).toEqual([0.125, 0, 0.25, 0.625]);
    expect(d.pmf('green')).toBe(0);
    expect(d.logpmf(7)).toBe(-Infinity);
    expect(d.mode).toBeNull();
    expectNear(d.entropy(), (3 * Math.LN2) / 8 + Math.LN2 / 2 - 0.625 * Math.log(0.625), 1e-15);
    const n = 5000;
    const sample = d.sampleWith(uniformStream(2), n);
    expect(sample).not.toContain(7);
    expect(Math.abs(sample.filter((s) => s === 'blue').length / n - 0.25)).toBeLessThan(0.03);
    expect(categoricalDist(['a', 'b']).probabilities).toEqual([0.5, 0.5]);
  });

  it('has joint, marginal and conditional laws', () => {
    const d = jointCategoricalDist<string | number>(
      [
        ['a', 'b'],
        ['x', 'y', 'z'],
        [0, 1],
      ],
      [
        [
          [1, 2],
          [3, 4],
          [5, 6],
        ],
        [
          [7, 8],
          [9, 10],
          [11, 12],
        ],
      ]
    );
    expectNear(d.pmf(['b', 'x', 1]), 8 / 78, 1e-15);
    expect(d.pmf(['b', 'q', 1])).toBe(0);
    expect(d.mode).toEqual(['b', 'z', 1]);
    expectAllNear(d.marginal(0).probabilities, [21 / 78, 57 / 78], 1e-15);
    expectAllNear(d.marginal(1).probabilities, [18 / 78, 26 / 78, 34 / 78], 1e-15);
    expectAllNear(d.conditional(1, ['b', 0]).probabilities, [7 / 27, 9 / 27, 11 / 27], 1e-15);
    expect(d.sampleWith(uniformStream(3))).toHaveLength(3);
    expect(
      jointCategoricalDist([
        ['a', 'b'],
        ['x', 'y'],
      ]).pmf(['a', 'y'])
    ).toBe(0.25);
  });

  it('checks its arguments', () => {
    expect(() => categoricalDist([])).toThrow(RangeError);
    expect(() => categoricalDist(['a', 'a'])).toThrow(RangeError);
    expect(() => categoricalDist(['a', 'b'], [1])).toThrow(RangeError);
    expect(() => categoricalDist(['a', 'b'], [-1, 2])).toThrow(RangeError);
    expect(() => categoricalDist(['a', 'b'], [0, 0])).toThrow(RangeError);
    expect(() => categoricalDist(wrongType('ab'))).toThrow(TypeError);
    expect(() => jointCategoricalDist([['a'], ['b', 'c']], [[1]])).toThrow(RangeError);
    expect(() => jointCategoricalDist(wrongType('ab'))).toThrow(TypeError);
    const d = jointCategoricalDist(
      [
        ['a', 'b'],
        ['x', 'y'],
      ],
      [
        [1, 0],
        [0, 0],
      ]
    );
    expect(() => d.marginal(2)).toThrow(RangeError);
    expect(() => d.pmf(['a'])).toThrow(RangeError);
    expect(() => d.conditional(0, ['y'])).toThrow(RangeError);
  });
});

describe('dirichletMultinomialDist', () => {
  it.each(oracle.dirichletMultinomial.map((c, i) => [i, c] as const))('case %i', (_, c) => {
    const d = dirichletMultinomialDist(c.alpha, c.n);
    // Differences of log-gamma values near 14,000 lose 4 digits.
    expectAllNear(c.x.map(d.pmf), c.pmf, 1e-10, 'pmf');
    expectAllNear(c.x.map(d.logpmf), c.logpmf, 1e-10, 'logpmf');
    expectAllNear(d.mean, c.mean, 1e-14, 'mean');
    expectAllNear(d.variance, c.variance, 1e-13, 'variance');
    c.cov.forEach((row, i) => expectAllNear(d.cov[i], row, 1e-13, 'cov'));
    expectNear(d.marginal(0).mean, c.mean[0], 1e-12);
    expectNear(d.marginal(0).variance, c.variance[0], 1e-12);
    const sample = d.sampleWith(uniformStream(4), 3000);
    expect(sample.every((s) => s.reduce((a, b) => a + b, 0) === c.n)).toBe(true);
    c.mean.forEach((m, i) => {
      const bound = 5 * Math.sqrt(c.variance[i] / 3000);
      expect(Math.abs(meanOf(sample.map((s) => s[i])) - m)).toBeLessThan(bound);
    });
  });

  it('sums to 1 and is 0 outside the support', () => {
    const d = dirichletMultinomialDist([0.5, 1.5, 3], 6);
    let sum = 0;
    for (let i = 0; i <= 6; i++) for (let j = 0; i + j <= 6; j++) sum += d.pmf([i, j, 6 - i - j]);
    expectNear(sum, 1, 1e-13);
    expect([d.pmf([1, 1, 1]), d.pmf([-1, 1, 6]), d.pmf([0.5, 0.5, 5])]).toEqual([0, 0, 0]);
    expect(d.pmf([NaN, 1, 5])).toBeNaN();
    expect(dirichletMultinomialDist([1, 1], 0).pmf([0, 0])).toBeCloseTo(1, 14);
    expect(() => d.pmf([1, 5])).toThrow(RangeError);
    expect(() => dirichletMultinomialDist([0, 1], 2)).toThrow(RangeError);
    expect(() => dirichletMultinomialDist([1, 1], 1.5)).toThrow(RangeError);
    expect(() => dirichletMultinomialDist(wrongType('11'), 1)).toThrow(TypeError);
  });
});

describe('binormalDist', () => {
  it.each(oracle.binormal.map((c, i) => [i, c] as const))('case %i', (_, c) => {
    const d = binormalDist(c.mu, c.sigma, c.rho);
    expectAllNear(c.x.map(d.pdf), c.pdf, 1e-13, 'pdf');
    // The rectangle probabilities have an absolute accuracy.
    expectAllNear(
      c.x.map((x) => d.cdf(x)),
      c.cdf,
      1e-12,
      'cdf',
      1e-16
    );
    expectAllNear(
      c.x.map((x) => d.sf(x)),
      c.sf,
      1e-12,
      'sf',
      1e-16
    );
    expectNear(d.entropy?.(), c.entropy, 1e-13, 'entropy');
    // The density is the marginal density times the conditional one.
    for (const [a, b] of c.x) {
      expectNear(d.marginal(0).pdf(a) * d.conditional(1, a).pdf(b), d.pdf([a, b]), 1e-13);
      expectNear(d.marginal(1).pdf(b) * d.conditional(0, b).pdf(a), d.pdf([a, b]), 1e-13);
    }
    const sample = d.sampleWith(uniformStream(5), 3000);
    for (const i of [0, 1] as const) {
      expect(
        ksDistance(
          sample.map((s) => s[i]),
          d.marginal(i).cdf
        )
      ).toBeLessThan(ksBound(3000));
    }
    const product = sample.map(
      ([a, b]) => ((a - c.mu[0]) * (b - c.mu[1])) / (c.sigma[0] * c.sigma[1])
    );
    expect(Math.abs(meanOf(product) - c.rho)).toBeLessThan(0.13);
  });

  it('handles infinite points and checks its arguments', () => {
    const d = binormalDist([0, 0], [1, 1], 0.5);
    expectNear(d.cdf([0, 0]), 1 / 3, 1e-15);
    expect(d.cdf([-Infinity, 1])).toBe(0);
    expectNear(d.cdf([Infinity, 1]), normalDist(0, 1).cdf(1), 1e-15);
    expect(d.cdf([Infinity, Infinity])).toBe(1);
    expect(d.cdf([NaN, 1])).toBeNaN();
    expect(() => binormalDist([0, 0], [1, 1], 1)).toThrow(RangeError);
    expect(() => binormalDist([0, 0], [1, 0], 0)).toThrow(DomainError);
    expect(() => binormalDist([0], [1, 1], 0)).toThrow(RangeError);
    expect(() => binormalDist(wrongType(0), [1, 1], 0)).toThrow(TypeError);
    expect(() => d.cdf([1])).toThrow(RangeError);
    expect(() => d.marginal(wrongType(2))).toThrow(RangeError);
  });
});

describe('names of the new families', () => {
  it('makes each family by name', () => {
    const names = distributionNames();
    for (const { name } of Object.values(EXTENDED_FAMILIES)) expect(names).toContain(name);
    expect(distributionByName('ArcSin', -1, 1).cdf(0)).toBeCloseTo(0.5, 15);
    expect(distributionByName('exponnorm', 1.5, 0, 2).mean).toBeCloseTo(3, 14);
    expect(distributionByName('Half Logistic').cdf(0)).toBe(0);
    expect(distributionByName('Benford').support()).toEqual([1, 9]);
  });

  it('works with the elementwise functions of part 1', () => {
    expect(cdf('ArcSin', [-1, 0, 1], -1, 1)).toEqual([0, expect.closeTo(0.5, 15), 1]);
    expect(pdf('Benford', 1, 10)).toBeCloseTo(Math.log10(2), 15);
    expect(icdf('Gibrat', 0.5, 0, 1)).toBeCloseTo(1, 14);
    // Parameters that are not valid give NaN, as in MATLAB.
    expect(cdf('ArcSin', 0.5, 1, -1)).toBeNaN();
    expect(cdf('Hoyt', 0.5, 2, 1)).toBeNaN();
  });
});
