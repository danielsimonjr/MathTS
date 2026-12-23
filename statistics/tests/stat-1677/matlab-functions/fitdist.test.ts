/**
 * `fitdist` against mpmath maximum-likelihood estimates (fitdist-1677-ref.py) and the interval
 * conventions of Octave's `*fit` functions (matlab-1677-ref.m).
 */
import { describe, it, expect } from 'vitest';
import oracle from './fitdist-1677-ref.json' with { type: 'json' };
import { fitdist, normalDist, kernelDist, type FitdistOptions } from '../../../src/analysis.js';
import { expectAllNear, expectNear, ksBound, ksDistance, wrongType } from '../oracle-helpers.js';

const LIFE = oracle.cases[0].data;

describe('fitdist', () => {
  it.each(oracle.cases.map((c) => [`${c.name} ${Object.keys(c.options).join(' ')}`, c] as const))(
    '%s',
    (_, c) => {
      const d = fitdist(c.data, c.name, c.options as FitdistOptions);
      expect(d.distributionName).toBe(c.name);
      // GeneralizedPareto lists its known threshold as a third parameter.
      const free = d.parameterValues.slice(0, c.values.length);
      expectAllNear(free, c.values, 1e-7, 'values');
      expectNear(d.negloglik(), c.negloglik, 1e-12, 'negloglik');
      const [lower, upper] = d.paramci();
      // The covariance is a numeric Hessian at the estimate: measured error up to 2e-6.
      expectAllNear(lower.slice(0, c.values.length), c.paramci[0], 1e-6, 'lower');
      expectAllNear(upper.slice(0, c.values.length), c.paramci[1], 1e-6, 'upper');
      if (c.cov === null) return;
      const cov = d.parameterCovariance.slice(0, c.cov.length);
      expectAllNear(
        cov.map((row) => row.slice(0, c.cov?.length)),
        c.cov,
        1e-5,
        'cov',
        1e-9
      );
    }
  );
});

describe('the members of a fit', () => {
  const d = fitdist(LIFE, 'Normal');

  it('is a distribution with truncate, iqr and random', () => {
    const [mu, sigma] = d.parameterValues;
    expectNear(d.iqr(), 1.3489795003921634 * sigma, 1e-13);
    expect(d.cdf(mu)).toBe(0.5);
    const cut = d.truncate(1, 4);
    const law = normalDist(mu, sigma);
    expectNear(cut.pdf(2), law.pdf(2) / (law.cdf(4) - law.cdf(1)), 1e-12);
    expect(cut.cdf(4)).toBe(1);
    const draws = (d.random(3000, 1, { seed: 3 }) as number[][]).map((r) => r[0]);
    expect(ksDistance(draws, d.cdf)).toBeLessThan(ksBound(3000));
  });

  it('changes the level of the limits, and reports the data', () => {
    const [narrow] = d.paramci({ alpha: 0.5 });
    expect(narrow[0]).toBeGreaterThan(d.paramci()[0][0]);
    expect(() => d.paramci({ alpha: 0 })).toThrow(RangeError);
    expect(d.inputData.data).toEqual(LIFE);
    expect(d.parameterNames).toEqual(['mu', 'sigma']);
    expect(fitdist(LIFE, 'GeneralizedPareto', { theta: 0.5 }).parameterIsFixed).toEqual([
      false,
      false,
      true,
    ]);
  });

  it('reads the frequencies as repeated observations', () => {
    const repeated = fitdist([1, 1, 1, 2, 5, 5], 'Lognormal');
    const weighted = fitdist([1, 2, 5, 9], 'lognormal', { frequency: [3, 1, 2, 0] });
    expectAllNear(weighted.parameterValues, repeated.parameterValues, 1e-14);
    expectAllNear(weighted.paramci(), repeated.paramci(), 1e-13);
  });

  it('fits a kernel distribution', () => {
    const k = fitdist(LIFE, 'Kernel', { bandwidth: 0.8, kernel: 'triangle' });
    expect(k.pdf(3)).toBe(kernelDist(LIFE, { bandwidth: 0.8, kernel: 'triangle' }).pdf(3));
    expect(k.paramci()).toEqual([[], []]);
  });

  it('rejects data and options that do not fit the family', () => {
    expect(() => fitdist([], 'Normal')).toThrow(RangeError);
    expect(() => fitdist([1, NaN], 'Normal')).toThrow();
    expect(() => fitdist([1, -1], 'Gamma')).toThrow(/positive/);
    expect(() => fitdist([1.5], 'Poisson')).toThrow(/integer/);
    expect(() => fitdist([1, 1, 1], 'Normal')).toThrow(RangeError);
    expect(() => fitdist([1, 2], 'NoLaw')).toThrow(/NoLaw/);
    expect(() => fitdist([1, 2], 'Hypergeometric')).toThrow(/cannot be fitted/);
    expect(() => fitdist([1, 2], 'Normal', { theta: 1 })).toThrow(TypeError);
    expect(() => fitdist([1, 2], 'Normal', { censoring: [1, 1] })).toThrow(/censored/);
    expect(() => fitdist([1, 2], 'Normal', { frequency: [1] })).toThrow(RangeError);
    expect(() => fitdist([1, 2], wrongType(3))).toThrow(TypeError);
  });
});
