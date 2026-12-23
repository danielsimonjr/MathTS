/**
 * The continuous families of issue #1679 against mpmath and SciPy (continuous-1679-ref.py).
 */
import { describe, it, expect } from 'vitest';
import oracle from './continuous-1679-ref.json' with { type: 'json' };
import * as stats from '../../../src/analysis.js';
import { type Distribution } from '../../../src/analysis.js';
import {
  expectAllNear,
  expectNear,
  ksBound,
  ksDistance,
  read,
  uniformStream,
} from '../../stat-1677/oracle-helpers.js';

const FACTORIES: Record<string, (...args: never[]) => Distribution> = {
  alphaDist: stats.alphaDist,
  anglitDist: stats.anglitDist,
  arcsineDist: stats.arcsineDist,
  argusDist: stats.argusDist,
  batesDist: stats.batesDist,
  beckmannDist: stats.beckmannDist,
  beniniDist: stats.beniniDist,
  benktanderGibratDist: stats.benktanderGibratDist,
  benktanderWeibullDist: stats.benktanderWeibullDist,
  betaPrimeDist: stats.betaPrimeDist,
  bradfordDist: stats.bradfordDist,
  chiDist: stats.chiDist,
  cosineDist: stats.cosineDist,
  crystalBallDist: stats.crystalBallDist,
  dagumDist: stats.dagumDist,
  davisDist: stats.davisDist,
  doubleGammaDist: stats.doubleGammaDist,
  doubleParetoLogNormalDist: stats.doubleParetoLogNormalDist,
  doubleWeibullDist: stats.doubleWeibullDist,
  exGaussianDist: stats.exGaussianDist,
  expGammaDist: stats.expGammaDist,
  exponentialPowerDist: stats.exponentialPowerDist,
  exponentiatedWeibullDist: stats.exponentiatedWeibullDist,
  fisherZDist: stats.fisherZDist,
  foldedCauchyDist: stats.foldedCauchyDist,
  foldedNormalDist: stats.foldedNormalDist,
  frechetDist: stats.frechetDist,
  gaussHypergeometricDist: stats.gaussHypergeometricDist,
  generalizedExponentialDist: stats.generalizedExponentialDist,
  generalizedGammaDist: stats.generalizedGammaDist,
  generalizedHalfLogisticDist: stats.generalizedHalfLogisticDist,
  generalizedHyperbolicDist: stats.generalizedHyperbolicDist,
  generalizedInverseGaussianDist: stats.generalizedInverseGaussianDist,
  generalizedLogisticDist: stats.generalizedLogisticDist,
  generalizedNormalDist: stats.generalizedNormalDist,
  gibratDist: stats.gibratDist,
  gompertzMakehamDist: stats.gompertzMakehamDist,
  halfCauchyDist: stats.halfCauchyDist,
  halfGeneralizedNormalDist: stats.halfGeneralizedNormalDist,
  halfLogisticDist: stats.halfLogisticDist,
  hjorthDist: stats.hjorthDist,
  hotellingTSquareDist: stats.hotellingTSquareDist,
  hoytDist: stats.hoytDist,
  hyperbolicDist: stats.hyperbolicDist,
  hyperexponentialDist: stats.hyperexponentialDist,
  smithBainDist: stats.smithBainDist,
};

/** Laws whose distribution function is a quadrature take a smaller sample. */
const SLOW = new Set([
  'beckmannDist',
  'doubleParetoLogNormalDist',
  'gaussHypergeometricDist',
  'generalizedHyperbolicDist',
  'generalizedInverseGaussianDist',
  'hoytDist',
  'hyperbolicDist',
]);

describe.each(oracle.univariate.map((c) => [`${c.name}(${JSON.stringify(c.args)})`, c] as const))(
  '%s',
  (_, c) => {
    const d = FACTORIES[c.name](...(c.args as never[]));

    it('has the density and the tails', () => {
      c.x.forEach((v, i) => {
        const x = read(v);
        expectNear(d.pdf(x), c.density[i], 1e-12, `density(${x})`);
        expectNear(d.logpdf(x), c.logDensity[i], 1e-12, `log density(${x})`, 1e-12);
        expectNear(d.cdf(x), c.cdf[i], 1e-12, `cdf(${x})`);
        expectNear(d.sf(x), c.sf[i], 1e-12, `sf(${x})`);
        expectNear(d.logcdf(x), Math.log(read(c.cdf[i])), 1e-10, `log cdf(${x})`, 1e-11);
        expectNear(d.logsf(x), Math.log(read(c.sf[i])), 1e-10, `log sf(${x})`, 1e-11);
      });
    });

    it('inverts them', () => {
      c.p.forEach((p, i) => {
        expectNear(d.quantile(p), c.quantile[i], 1e-9, `quantile(${p})`, 1e-12);
        expectNear(d.isf(p), c.isf[i], 1e-9, `isf(${p})`, 1e-12);
      });
      expect(d.isf(-0.1)).toBeNaN();
      expect(d.quantile(NaN)).toBeNaN();
    });

    it('has its moments, entropy, support and mode', () => {
      expectNear(d.mean, c.mean, 1e-12, 'mean', 1e-13);
      expectNear(d.variance, c.variance, 1e-12, 'variance');
      expectNear(d.skewness, c.skewness, 1e-9, 'skewness', 1e-11);
      expectNear(d.kurtosis, c.kurtosis, 1e-9, 'kurtosis', 1e-10);
      expectNear(d.entropy(), c.entropy, 1e-9, 'entropy', 1e-11);
      expectAllNear(d.support(), c.support, 1e-14, 'support');
      const top = d.pdf(d.mode) * (1 + 1e-12);
      c.x.forEach((x) => expect(d.pdf(read(x))).toBeLessThanOrEqual(top));
      const step = 1e-3 * (d.isf(0.25) - d.quantile(0.25));
      expect(d.pdf(d.mode - step)).toBeLessThanOrEqual(top);
      expect(d.pdf(d.mode + step)).toBeLessThanOrEqual(top);
    });

    it('is defined outside the support and at the ends', () => {
      const [a, b] = d.support();
      expect([d.cdf(-Infinity), d.cdf(Infinity), d.sf(-Infinity), d.sf(Infinity)]).toEqual([
        0, 1, 1, 0,
      ]);
      expect([d.pdf(NaN), d.cdf(NaN), d.sf(NaN)]).toEqual([NaN, NaN, NaN]);
      if (a > -Infinity) expect([d.pdf(a - 1), d.cdf(a - 1), d.sf(a - 1)]).toEqual([0, 0, 1]);
      if (b < Infinity) expect([d.pdf(b + 1), d.cdf(b + 1), d.sf(b + 1)]).toEqual([0, 1, 0]);
      expect([d.quantile(0), d.quantile(1), d.isf(0), d.isf(1)]).toEqual([a, b, b, a]);
    });

    it('samples the law', () => {
      const n = SLOW.has(c.name) ? 500 : 4000;
      const uniform = uniformStream(1679);
      const sample = Array.from({ length: n }, () => Number(d.sampleWith?.(uniform)));
      expect(ksDistance(sample, d.cdf)).toBeLessThan(ksBound(n));
    });
  }
);

describe('arguments', () => {
  const cases = [...new Map(oracle.univariate.map((c) => [c.name, c.args])).entries()];

  it.each(cases)('%s refuses wrong types, options and non-finite arguments', (name, args) => {
    const make = FACTORIES[name] as (...args: unknown[]) => Distribution;
    args.forEach((_, i) => {
      const withArgument = (value: unknown): unknown[] => args.map((a, j) => (j === i ? value : a));
      expect(() => make(...withArgument({})), `argument ${i}`).toThrow(TypeError);
      expect(() => make(...withArgument(NaN)), `argument ${i}`).toThrow(name);
      expect(() => make(...withArgument(Infinity)), `argument ${i}`).toThrow(name);
    });
    // Options that no constructor reads are an error, not silently ignored.
    const refusals = Array.from({ length: 6 }, (_, filled) => {
      try {
        make(...args, ...new Array<number>(filled).fill(1), { upper: true });
        return '';
      } catch (error) {
        return (error as Error).message;
      }
    });
    expect(refusals.join()).toContain(`${name}: takes at most`);
  });
});

describe('far tails', () => {
  // Expected values from mpmath with 30 digits.
  it('keeps the digits of a reciprocal normal law', () => {
    const d = stats.alphaDist(1);
    expectNear(d.sf(1e9), 2.8759997108297835e-10, 1e-12);
    expectNear(d.sf(1e14), 2.875999709391798e-15, 1e-12);
    expectNear(d.isf(2.8759997108297835e-10), 1e9, 1e-12);
  });

  it('keeps the digits of an F law whose ratio rounds to 1', () => {
    expectNear(stats.fDist(0.02, 2).sf(1e-17), 0.3543457709653445, 1e-12);
    expectNear(stats.fDist(2, 0.02).cdf(1e17), 0.3543457709653418, 1e-12);
  });
});
