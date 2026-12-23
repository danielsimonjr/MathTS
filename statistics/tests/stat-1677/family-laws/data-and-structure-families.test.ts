/**
 * Distributions from data, systems and graphs, and the multivariate families of issue #1677.
 *
 * Oracles: families-1677-ref.py (mpmath quadrature of the kernels, NumPy, SciPy, NetworkX). The
 * fault trees use the inclusion-exclusion formulas for exponential lifetimes, and `kernelDist` its
 * definition as a scaled kernel mixture: no engine for either is available.
 */
import { describe, it, expect } from 'vitest';
import { DomainError } from '@danielsimonjr/mathts-core';
import oracle from './families-1677-ref.json' with { type: 'json' };
import {
  bernoulliDist,
  betaBinomialDist,
  birnbaumSaundersDist,
  burrDist,
  cauchyDist,
  censoredDist,
  dirichletDist,
  dirichletPdf,
  empiricalDist,
  erlangDist,
  exponentialDist,
  extremeValueDist,
  failureDist,
  fitMultivariateNormal,
  geometricDist,
  geometricPMF,
  gevDist,
  gompertzMakehamDist,
  graphPropertyDist,
  gumbelDist,
  halfNormalDist,
  hypoexponentialDist,
  inverseGammaDist,
  kernelDist,
  kernelMixtureDist,
  multivariateNormal,
  normalDist,
  poissonDist,
  chiSquaredQuantile,
  type KernelMixtureKernel,
  type GraphPropertyName,
} from '../../../src/analysis.js';
import {
  expectAllNear,
  expectNear,
  ksBound,
  ksDistance,
  meanOf,
  uniformStream,
  wrongType,
} from '../oracle-helpers.js';

describe('empiricalDist', () => {
  it.each(oracle.empirical.map((c) => [c.weights === null ? 'equal' : 'given', c] as const))(
    'has the masses and moments of the sample with %s weights',
    (_, c) => {
      const d = empiricalDist(c.data, c.weights === null ? {} : { weights: c.weights });
      c.values.forEach((v, i) => {
        expectNear(d.pmf?.(v), c.mass[i], 1e-14, 'mass');
        expectNear(d.cdf(v), c.cdf[i], 1e-14, 'cdf');
        expect(d.quantile(c.cdf[i] - 1e-9)).toBe(v);
      });
      expect(d.pmf?.(1.5)).toBe(0);
      expectNear(d.mean, c.mean, 1e-14, 'mean');
      expectNear(d.variance, c.variance, 1e-13, 'variance');
      expectNear(d.skewness, c.skewness, 1e-12, 'skewness');
      expectNear(d.kurtosis, c.kurtosis, 1e-12, 'kurtosis');
      expectNear(d.entropy(), c.entropy, 1e-13, 'entropy');
      const uniform = uniformStream(3);
      const draws = Array.from({ length: 3000 }, () => Number(d.sampleWith?.(uniform)));
      expect(draws.every((v) => c.values.includes(v))).toBe(true);
      expect(Math.abs(meanOf(draws) - c.mean)).toBeLessThan(5 * Math.sqrt(c.variance / 3000));
    }
  );

  it('rejects bad data', () => {
    expect(() => empiricalDist([])).toThrow(RangeError);
    expect(() => empiricalDist([1, NaN])).toThrow(RangeError);
    expect(() => empiricalDist([1, 2], { weights: [1] })).toThrow(RangeError);
    expect(() => empiricalDist([1, 2], { weights: [-1, 2] })).toThrow(RangeError);
    expect(() => empiricalDist(wrongType('12'))).toThrow(TypeError);
    expect(() => empiricalDist([1, 2], wrongType({ weight: [1, 1] }))).toThrow(TypeError);
  });
});

describe('kernelMixtureDist', () => {
  it.each(oracle.kernels.map((c) => [c.kernel, c] as const))('%s kernel', (name, c) => {
    const d = kernelMixtureDist(c.data, {
      kernel: name as KernelMixtureKernel,
      bandwidth: c.bandwidth,
    });
    c.x.forEach((x, i) => {
      expectNear(d.pdf?.(x), c.density[i], 1e-13, `pdf(${x})`);
      expectNear(d.cdf(x), c.cdf[i], 1e-13, `cdf(${x})`);
      if (c.density[i] > 0) expectNear(d.quantile(c.cdf[i]), x, 1e-10, 'quantile');
    });
    expectNear(d.mean, c.mean, 1e-14, 'mean');
    expectNear(d.variance, c.variance, 1e-13, 'variance');
    expectNear(d.skewness, c.skewness, 1e-12, 'skewness');
    expectNear(d.kurtosis, c.kurtosis, 1e-12, 'kurtosis');
    const uniform = uniformStream(5);
    const draws = Array.from({ length: 3000 }, () => Number(d.sampleWith?.(uniform)));
    expect(ksDistance(draws, d.cdf)).toBeLessThan(ksBound(3000));
  });

  it('selects the bandwidth by the reference rules', () => {
    // s = 1.5811388300841898, quartile range / 1.349 = 1.4826 and 5^(-1/5) = 0.7247796636776955.
    const data = [1, 2, 3, 4, 5];
    const s = Math.sqrt(2.5);
    const variance = (bandwidth: 'silverman' | 'scott' | 'oversmooth'): number =>
      Math.sqrt(kernelMixtureDist(data, { bandwidth }).variance - 2);
    expectNear(variance('silverman'), 0.9 * (2 / 1.3489795003921634) * 0.7247796636776955, 1e-12);
    expectNear(variance('scott'), 1.0592238410488122 * s * 0.7247796636776955, 1e-12);
    expectNear(variance('oversmooth'), 1.1439 * s * 0.7247796636776955, 1e-4);
  });

  it('leaves out observations of weight 0 and rejects bad options', () => {
    const d = kernelMixtureDist([0, 50], { bandwidth: 1, weights: [1, 0], kernel: 'uniform' });
    expect(d.support()).toEqual([-1, 1]);
    expect(() => kernelMixtureDist([1, 2], { kernel: wrongType('tophat') })).toThrow(TypeError);
    expect(() => kernelMixtureDist([1, 2], { bandwidth: 0 })).toThrow(DomainError);
    expect(() => kernelMixtureDist([1, 1])).toThrow(RangeError);
  });
});

describe('kernelDist', () => {
  const data = [0.4, 1.1, 1.9, 2.2, 4.5];

  it.each([
    ['normal', 'gaussian', 1],
    ['box', 'uniform', 3],
    ['triangle', 'triangular', 6],
    ['epanechnikov', 'epanechnikov', 5],
  ] as const)('%s is the kernel scaled to the variance 1', (kernel, plain, factor) => {
    const d = kernelDist(data, { kernel, bandwidth: 0.6 });
    const reference = kernelMixtureDist(data, {
      kernel: plain,
      bandwidth: 0.6 * Math.sqrt(factor),
    });
    for (const x of [-0.2, 0.9, 2, 3.8]) {
      expectNear(d.pdf?.(x), reference.pdf?.(x) ?? NaN, 1e-13);
      expectNear(d.cdf(x), reference.cdf(x), 1e-13);
    }
    // Population variance of the data plus the squared bandwidth.
    const m = meanOf(data);
    expectNear(d.variance, meanOf(data.map((v) => (v - m) ** 2)) + 0.36, 1e-13);
  });

  it('has the MATLAB default bandwidth median(|x - median|)/0.6745 (4/(3n))^(1/5)', () => {
    // median 1.9; absolute deviations 1.5, 0.8, 0, 0.3, 2.6 with the median 0.8.
    expectNear(kernelDist(data).bandwidth, (0.8 / 0.6745) * (4 / 15) ** 0.2, 1e-12);
  });

  it('transforms a bounded support', () => {
    const h = 0.5;
    const phi = normalDist().pdf;
    const cdf = normalDist().cdf;
    const positive = kernelDist(data, { support: 'positive', bandwidth: h });
    const between = kernelDist(data, { support: [0, 5], bandwidth: h });
    const logit = (v: number): number => Math.log(v / (5 - v));
    for (const x of [0.3, 1.5, 4]) {
      const density = (t: number, y: (v: number) => number): number =>
        meanOf(data.map((v) => (phi?.((t - y(v)) / h) ?? NaN) / h));
      expectNear(positive.pdf?.(x), density(Math.log(x), Math.log) / x, 1e-12);
      expectNear(
        positive.cdf(x),
        meanOf(data.map((v) => cdf((Math.log(x) - Math.log(v)) / h))),
        1e-12
      );
      expectNear(between.pdf?.(x), (density(logit(x), logit) * 5) / (x * (5 - x)), 1e-12);
    }
    expect(positive.pdf?.(-1)).toBe(0);
    expect(between.cdf(6)).toBe(1);
    expect(() => kernelDist([-1, 2], { support: 'positive' })).toThrow(RangeError);
  });
});

describe('dirichletDist', () => {
  it.each(oracle.dirichlet.map((c) => [c.alpha.join(', '), c] as const))('alpha %s', (_, c) => {
    const d = dirichletDist(c.alpha);
    c.x.forEach((x, i) => {
      expectNear(d.pdf(x), c.pdf[i], 1e-12);
      expectNear(d.logpdf(x), c.logpdf[i], 1e-12);
      expectNear(dirichletPdf(x, c.alpha), c.pdf[i], 1e-12);
    });
    expectAllNear(d.mean, c.mean, 1e-14);
    expectAllNear(d.variance, c.variance, 1e-13);
    expectAllNear(d.cov, c.cov, 1e-13);
    expectNear(d.entropy(), c.entropy, 1e-12);
    const draws = d.sampleWith(uniformStream(11), 3000);
    c.mean.forEach((m, j) => {
      const column = draws.map((r) => r[j]);
      expect(ksDistance(column, d.marginal(j).cdf)).toBeLessThan(ksBound(3000));
      expect(Math.abs(meanOf(column) - m)).toBeLessThan(5 * Math.sqrt(c.variance[j] / 3000));
    });
    expect(draws.every((r) => Math.abs(r.reduce((a, b) => a + b, 0) - 1) < 1e-12)).toBe(true);
  });

  it('rejects a point outside of the simplex (as SciPy) and bad parameters', () => {
    expect(() => dirichletDist([2, 3]).pdf([-0.1, 1.1])).toThrow(/simplex/);
    expect(() => dirichletDist([1, -1])).toThrow(RangeError);
  });
});

describe('multivariateNormal', () => {
  it.each(oracle.mvn.map((c, i) => [`${c.upper.length} dimensions, case ${i}`, c] as const))(
    'cdf in %s',
    (_, c) => {
      expectNear(multivariateNormal(c.mean, c.cov).cdf(c.upper), c.cdf, 0, 'cdf', c.tol);
    }
  );

  it('fits by maximum likelihood', () => {
    const { data, mean, cov, fixedMean, fixedCov, logcdf } = oracle.mvnFit;
    expectAllNear(fitMultivariateNormal(data).mean, mean, 1e-14);
    expectAllNear(fitMultivariateNormal(data).cov, cov, 1e-13);
    expectAllNear(fitMultivariateNormal(data, { fixMean: [1.5, 2] }).cov, fixedMean.cov, 1e-13);
    const identity = [
      [1, 0],
      [0, 1],
    ];
    expectAllNear(fitMultivariateNormal(data, { fixCov: identity }).cov, fixedCov.cov, 0);
    const d = multivariateNormal(
      [0, 0],
      [
        [1, 0.3],
        [0.3, 1],
      ]
    );
    expectNear(d.logcdf([-1, 0.2]), logcdf, 1e-10);
  });

  it('takes lower limits and gives marginals', () => {
    const d = multivariateNormal(
      [0, 0, 1],
      [
        [1, 0, 0],
        [0, 4, 1],
        [0, 1, 2],
      ]
    );
    const phi = normalDist().cdf;
    // The first variable is independent of the others.
    expectNear(
      d.cdf([1, Infinity, Infinity], { lower: [-1, -Infinity, -Infinity] }),
      phi(1) - phi(-1),
      1e-14
    );
    expect(d.marginal([2, 1]).mean).toEqual([1, 0]);
    expect(d.marginal([2, 1]).cov).toEqual([
      [2, 1],
      [1, 4],
    ]);
  });
});

describe('failureDist', () => {
  const [a, b, c] = [1, 2, 3.5];
  const events = { a: exponentialDist(a), b: exponentialDist(b), c: exponentialDist(c) };
  const S = (rate: number, t: number): number => Math.exp(-rate * t);

  it('series system: the minimum of exponentials', () => {
    const d = failureDist({ or: ['a', 'b', 'c'] }, events);
    expectNear(d.mean, 1 / (a + b + c), 1e-10);
    expectNear(d.variance, 1 / (a + b + c) ** 2, 1e-9);
    expectNear(d.sf(0.7), S(a + b + c, 0.7), 1e-14);
    expectNear(d.pdf?.(0.2), (a + b + c) * S(a + b + c, 0.2), 1e-13);
    expectNear(d.quantile(0.5), Math.LN2 / (a + b + c), 1e-10);
  });

  it('parallel and 2-of-3 systems', () => {
    const parallel = failureDist({ and: ['a', 'b'] }, events);
    expectNear(parallel.mean, 1 / a + 1 / b - 1 / (a + b), 1e-10);
    expectNear(parallel.cdf(0.4), (1 - S(a, 0.4)) * (1 - S(b, 0.4)), 1e-14);
    const same = { x: exponentialDist(2), y: exponentialDist(2), z: exponentialDist(2) };
    const vote = failureDist({ atLeast: 2, of: ['x', 'y', 'z'] }, same);
    expectNear(vote.mean, 5 / (6 * 2), 1e-10);
    expectNear(vote.sf(0.3), 3 * S(4, 0.3) - 2 * S(6, 0.3), 1e-13);
  });

  it('handles an event that several gates share', () => {
    const tree = failureDist({ or: [{ and: ['a', 'b'] }, { and: ['a', 'c'] }] }, events);
    const direct = failureDist((f) => f.a && (f.b || f.c), events);
    for (const t of [0.1, 0.9, 3]) {
      const wanted = (1 - S(a, t)) * (1 - S(b + c, t));
      expectNear(tree.cdf(t), wanted, 1e-13);
      expectNear(direct.cdf(t), wanted, 1e-13);
    }
    const draws = Array.from(
      { length: 2000 },
      (
        (u) => () =>
          Number(tree.sampleWith?.(u))
      )(uniformStream(2))
    );
    expect(ksDistance(draws, tree.cdf)).toBeLessThan(ksBound(2000));
  });

  it('rejects structures that are not fault trees', () => {
    expect(() => failureDist('d', events)).toThrow();
    expect(() => failureDist((f) => !f.a, events)).toThrow(RangeError);
    expect(() => failureDist('a', { a: poissonDist(2) })).toThrow(TypeError);
  });
});

describe('graphPropertyDist', () => {
  it.each(oracle.graphs.map((c) => [`${c.property} of ${JSON.stringify(c.model)}`, c] as const))(
    '%s',
    (_, c) => {
      const model = c.model.p === undefined ? { vertices: 4, edges: 3 } : { vertices: 4, p: 0.3 };
      const d = graphPropertyDist(c.property as GraphPropertyName, model);
      expect(d.exact).toBe(true);
      c.pmf.forEach((p, k) => expectNear(d.pmf?.(k), p, 1e-13, `pmf(${k})`, 1e-16));
    }
  );

  it('estimates by simulation when there are too many graphs', () => {
    const model = { vertices: 4, p: 0.3 };
    const exact = graphPropertyDist('componentCount', model);
    const estimate = graphPropertyDist('componentCount', model, { maxOutcomes: 10, samples: 4000 });
    expect(estimate.exact).toBe(false);
    expect(estimate.sampleCount).toBe(4000);
    for (const k of [1, 2, 3, 4]) {
      expect(Math.abs((estimate.pmf?.(k) ?? NaN) - (exact.pmf?.(k) ?? NaN))).toBeLessThan(0.04);
    }
  });

  it('takes a property function and a sampler', () => {
    const d = graphPropertyDist((g) => g.edges.length >= 2, { vertices: 3, p: 0.5 });
    expectNear(d.pmf?.(1), 0.5, 1e-14);
    const fixed = graphPropertyDist(
      'triangleCount',
      {
        vertices: 3,
        sample: () => [
          [0, 1],
          [1, 2],
          [0, 2],
        ],
      },
      { samples: 10 }
    );
    expect(fixed.pmf?.(1)).toBe(1);
    expect(() => graphPropertyDist('edgeCount', { vertices: 3, p: 2 })).toThrow(RangeError);
  });
});

describe('censoredDist (CensoredDistribution)', () => {
  it('puts the tails on the thresholds', () => {
    const c = oracle.censored;
    const d = censoredDist(normalDist(0.3, 1.1), -0.5, 1.2);
    expectNear(d.mean, c.mean, 1e-9);
    expectNear(d.variance, c.variance, 1e-9);
    expectNear(d.cdf(-0.5), c.massLower, 1e-13);
    expect(d.cdf(1.2)).toBe(1);
    expectNear(d.cdf(0), c.cdf0, 1e-13);
    expectNear(d.quantile(0.5), c.median, 1e-12);
    expect(d.quantile(0.99)).toBe(c.q99);
    expect(d.quantile(0.01)).toBe(c.q01);
  });
});

describe('geometric conventions', () => {
  it('geometricPMF counts trials, or failures on request', () => {
    expect(geometricPMF(0, 0.5)).toBe(0);
    expect(geometricPMF(1, 0.5)).toBe(0.5);
    expect(geometricPMF(0, 0.5, { failures: true })).toBe(0.5);
    expect(geometricPMF(3, 0.5, { failures: true })).toBe(0.0625);
    expect(geometricPMF(-1, 0.5, { failures: true })).toBe(0);
    expect(
      Array.from(geometricPMF(new Float64Array([0, 1]), 0.25, { failures: true }) as Float64Array)
    ).toEqual([0.25, 0.1875]);
    // mpmath: 1e-17 * (1 - 1e-17)^1e17. `1 - p` rounds to 1 here.
    expectNear(geometricPMF(1e17, 1e-17) as number, 3.678794411714423e-18, 1e-14);
    expect(geometricPMF(1, 0)).toBeNaN();
    expect(() => geometricPMF(1, 0.5, { failure: true })).toThrow(TypeError);
  });

  it('geometricDist has the same two supports', () => {
    expect(geometricDist(0.5).support()).toEqual([1, Infinity]);
    expect(geometricDist(0.5, { failures: true }).support()).toEqual([0, Infinity]);
    expect(geometricDist(1).mean).toBe(1);
  });
});

describe('conventions and parameter checks', () => {
  it('extremeValueDist is the minimum type and gumbelDist the maximum type', () => {
    expectNear(extremeValueDist(0, 1).cdf(0), 1 - Math.exp(-1), 1e-15);
    expectNear(gumbelDist(0, 1).cdf(0), Math.exp(-1), 1e-15);
    for (const x of [-2, 0.5, 1.5]) {
      expectNear(extremeValueDist(1, 2).cdf(x), gumbelDist(-1, 2).sf(-x), 1e-14);
    }
  });

  it('moments that do not exist are NaN or infinite', () => {
    expect(cauchyDist().mean).toBeNaN();
    expect(cauchyDist().variance).toBeNaN();
    expect(gevDist(0.6).variance).toBe(Infinity);
    expect(gevDist(1.2).mean).toBe(Infinity);
    expect(inverseGammaDist(1).mean).toBe(Infinity);
    expect(burrDist(1, 1, 1).mean).toBe(Infinity);
  });

  it('chiSquaredQuantile is accurate at small levels (scipy.stats.chi2.ppf)', () => {
    expectNear(chiSquaredQuantile(0.05, 3), 0.35184631774927144, 1e-12);
    expectNear(chiSquaredQuantile(0.05, 4), 0.7107230213973241, 1e-12);
  });

  it('rejects parameters outside of their domain', () => {
    expect(() => bernoulliDist(1.5)).toThrow(DomainError);
    expect(() => betaBinomialDist(3, 0, 1)).toThrow(DomainError);
    expect(() => birnbaumSaundersDist(-1, 1)).toThrow(DomainError);
    expect(() => erlangDist(2.5)).toThrow(RangeError);
    expect(() => halfNormalDist(0)).toThrow(DomainError);
    expect(() => hypoexponentialDist([1, 0])).toThrow(DomainError);
    expect(() => hypoexponentialDist([])).toThrow(RangeError);
    expect(() => gompertzMakehamDist(1, 1, -1)).toThrow(RangeError);
    expect(() => cauchyDist(wrongType('x'))).toThrow(TypeError);
  });
});
