/**
 * Distribution families of issue #1677 against SciPy and mpmath (families-1677-ref.py).
 */
import { describe, it, expect } from 'vitest';
import oracle from './families-1677-ref.json' with { type: 'json' };
import * as stats from '../../../src/analysis.js';
import { type Distribution } from '../../../src/analysis.js';
import {
  expectAllNear,
  expectNear,
  ksBound,
  ksDistance,
  read,
  uniformStream,
} from '../oracle-helpers.js';

const FACTORIES: Record<string, (...args: never[]) => Distribution> = {
  betaDist: stats.betaDist,
  binomialDist: stats.binomialDist,
  chiSquaredDist: stats.chiSquaredDist,
  exponentialDist: stats.exponentialDist,
  fDist: stats.fDist,
  gammaDist: stats.gammaDist,
  logNormalDist: stats.logNormalDist,
  normalDist: stats.normalDist,
  poissonDist: stats.poissonDist,
  tDist: stats.tDist,
  uniformDist: stats.uniformDist,
  hypergeometricDist: stats.hypergeometricDist,
  bernoulliDist: stats.bernoulliDist,
  betaBinomialDist: stats.betaBinomialDist,
  birnbaumSaundersDist: stats.birnbaumSaundersDist,
  burrDist: stats.burrDist,
  cauchyDist: stats.cauchyDist,
  inverseGammaDist: stats.inverseGammaDist,
  erlangDist: stats.erlangDist,
  extremeValueDist: stats.extremeValueDist,
  gumbelDist: stats.gumbelDist,
  gevDist: stats.gevDist,
  generalizedParetoDist: stats.generalizedParetoDist,
  halfNormalDist: stats.halfNormalDist,
  geometricDist: stats.geometricDist,
  invGaussDist: stats.invGaussDist,
  gompertzMakehamDist: stats.gompertzMakehamDist,
  hypoexponentialDist: stats.hypoexponentialDist,
};

const make = (name: string, args: readonly unknown[]): Distribution =>
  FACTORIES[name](...(args as never[]));

describe.each(oracle.univariate.map((c) => [`${c.name}(${JSON.stringify(c.args)})`, c] as const))(
  '%s',
  (_, c) => {
    const d = make(c.name, c.args);

    it('has the density, distribution and survivor functions of the engine', () => {
      const density = c.discrete ? d.pmf : d.pdf;
      const logDensity = c.discrete ? d.logpmf : d.logpdf;
      c.x.forEach((v, i) => {
        const x = read(v);
        expectNear(density?.(x), c.density[i], 1e-11, `density(${x})`);
        expectNear(logDensity?.(x), c.logDensity[i], 1e-11, `log density(${x})`, 1e-12);
        expectNear(d.cdf(x), c.cdf[i], 1e-11, `cdf(${x})`);
        expectNear(d.sf(x), c.sf[i], 1e-11, `sf(${x})`, 1e-17);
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

    it('has its moments, entropy and support', () => {
      expectNear(d.mean, c.mean, 1e-10, 'mean', 1e-14);
      expectNear(d.variance, c.variance, 1e-10, 'variance');
      expectNear(d.skewness, c.skewness, 1e-9, 'skewness', 1e-12);
      expectNear(d.kurtosis, c.kurtosis, 1e-9, 'kurtosis', 1e-11);
      expectNear(d.entropy(), c.entropy, 1e-9, 'entropy', 1e-12);
      expectAllNear(d.support(), c.support, 1e-14, 'support');
    });

    it('samples the law', () => {
      const n = 4000;
      const uniform = uniformStream(1677);
      const sample = Array.from({ length: n }, () => Number(d.sampleWith?.(uniform)));
      if (!c.discrete) {
        expect(ksDistance(sample, d.cdf)).toBeLessThan(ksBound(n));
        return;
      }
      for (const v of c.x) {
        const x = read(v);
        const fraction = sample.filter((s) => s <= x).length / n;
        // The bound of the Kolmogorov law also holds for a discrete one.
        expect(Math.abs(fraction - d.cdf(x))).toBeLessThan(ksBound(n));
      }
    });
  }
);
