/**
 * The integer-valued families of issue #1679 against mpmath and SciPy (discrete-1679-ref.py).
 */
import { describe, it, expect } from 'vitest';
import oracle from './discrete-1679-ref.json' with { type: 'json' };
import * as stats from '../../../src/analysis.js';
import { type Distribution } from '../../../src/analysis.js';
import {
  expectAllNear,
  expectNear,
  ksBound,
  uniformStream,
} from '../../stat-1677/oracle-helpers.js';

const FACTORIES: Record<string, (...args: never[]) => Distribution> = {
  benfordDist: stats.benfordDist,
  betaBinomialDist: stats.betaBinomialDist,
  betaNegativeBinomialDist: stats.betaNegativeBinomialDist,
  binomialDist: stats.binomialDist,
  boltzmannDist: stats.boltzmannDist,
  borelTannerDist: stats.borelTannerDist,
  discreteLaplaceDist: stats.discreteLaplaceDist,
  fisherHypergeometricDist: stats.fisherHypergeometricDist,
};

describe.each(oracle.univariate.map((c) => [`${c.name}(${JSON.stringify(c.args)})`, c] as const))(
  '%s',
  (_, c) => {
    const d = FACTORIES[c.name](...(c.args as never[]));

    it('has the masses and the tails', () => {
      c.x.forEach((k, i) => {
        // The log-gamma terms of a large hypergeometric table add up to a relative error of 1e-12.
        expectNear(d.pmf?.(k), c.density[i], 1e-11, `pmf(${k})`);
        expectNear(d.logpmf?.(k), c.logDensity[i], 1e-11, `logpmf(${k})`, 1e-11);
        expectNear(d.cdf(k), c.cdf[i], 1e-11, `cdf(${k})`);
        expectNear(d.sf(k), c.sf[i], 1e-11, `sf(${k})`);
        expect(d.cdf(k + 0.5)).toBe(d.cdf(k));
        expect(d.pmf?.(k + 0.5)).toBe(0);
      });
    });

    it('inverts them', () => {
      expect(c.p.map((p) => d.quantile(p))).toEqual(c.quantile);
      expect(c.p.map((p) => d.isf(p))).toEqual(c.isf);
      expect(d.quantile(NaN)).toBeNaN();
    });

    it('has its moments, entropy, support and mode', () => {
      expectNear(d.mean, c.mean, 1e-10, 'mean', 1e-13);
      expectNear(d.variance, c.variance, 1e-10, 'variance');
      expectNear(d.skewness, c.skewness, 1e-9, 'skewness', 1e-10);
      expectNear(d.kurtosis, c.kurtosis, 1e-9, 'kurtosis', 1e-9);
      expectNear(d.entropy(), c.entropy, 1e-9, 'entropy');
      expectAllNear(d.support(), c.support, 0, 'support');
      // Two values can share the largest mass.
      expectNear(d.pmf?.(d.mode), d.pmf?.(c.mode) ?? NaN, 1e-12, 'mode');
    });

    it('is defined outside the support', () => {
      const [a, b] = d.support();
      if (a > -Infinity) expect([d.pmf?.(a - 1), d.cdf(a - 1), d.sf(a - 1)]).toEqual([0, 0, 1]);
      if (b < Infinity) expect([d.pmf?.(b + 1), d.cdf(b + 1), d.sf(b + 1)]).toEqual([0, 1, 0]);
      expect([d.cdf(-Infinity), d.cdf(Infinity), d.pmf?.(NaN), d.cdf(NaN)]).toEqual([
        0,
        1,
        NaN,
        NaN,
      ]);
    });

    it('samples the law', () => {
      const n = 4000;
      const uniform = uniformStream(1679);
      const sample = Array.from({ length: n }, () => Number(d.sampleWith?.(uniform)));
      expect(sample.every(Number.isInteger)).toBe(true);
      for (const k of c.x) {
        const fraction = sample.filter((s) => s <= k).length / n;
        // The bound of the Kolmogorov law also holds for a discrete one.
        expect(Math.abs(fraction - d.cdf(k))).toBeLessThan(ksBound(n));
      }
    });
  }
);

describe('laws without a mean', () => {
  it('inverts a tail that ends far out', () => {
    const d = stats.betaNegativeBinomialDist(2, 0.3, 1);
    expect(d.mean).toBe(Infinity);
    // mpmath: 1 - sum of the masses B(2.3, 1 + k) (k + 1) / B(0.3, 1) for k up to 1000.
    expectNear(d.sf(1000), 0.14676375577776085, 1e-12);
    for (const p of [0.1, 0.5, 0.9, 0.999]) {
      const k = d.quantile(p);
      expect(d.cdf(k)).toBeGreaterThanOrEqual(p);
      if (k > 0) expect(d.cdf(k - 1)).toBeLessThan(p);
    }
    // P(X > k) falls as k^-0.3, so this value is above the largest exact integer.
    expect(d.isf(1e-9)).toBe(Infinity);
    expect(Number.isFinite(d.entropy())).toBe(true);
  });
});
