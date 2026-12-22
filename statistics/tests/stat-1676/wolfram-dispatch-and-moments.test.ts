import { describe, it, expect } from 'vitest';
import {
  normalDist,
  exponentialDist,
  gammaDist,
  poissonDist,
  binomialDist,
  uniformDist,
  tDist,
  multivariateNormal,
  isDistribution,
  pdf,
  pmf,
  logpdf,
  logpmf,
  cdf,
  logcdf,
  inverseCDF,
  sf,
  ccdf,
  survivalFunction,
  logsf,
  logccdf,
  isf,
  iccdf,
  inverseSurvivalFunction,
  ilogcdf,
  ilogccdf,
  hazardFunction,
  likelihood,
  logLikelihood,
  nnlf,
  characteristicFunction,
  momentGeneratingFunction,
  centralMomentGeneratingFunction,
  factorialMomentGeneratingFunction,
  cumulant,
  rarerProbability,
  distributed,
  conditioned,
  expectation,
  nExpectation,
  probability,
  nProbability,
  momentConvert,
  distributionParameterAssumptions,
  distributionParameterQ,
  fitLocScale,
} from '../../src/analysis.js';

function expectClose(actual: number, expected: number, relTol = 1e-9, absTol = 1e-11): void {
  const diff = Math.abs(actual - expected);
  expect(diff).toBeLessThanOrEqual(Math.max(absTol, relTol * Math.abs(expected)));
}

describe('STAT-1 (#1676): Generic distribution dispatchers (Wolfram & SciPy forms)', () => {
  it('dispatches scalar, array, Float64Array, and multivariate arguments accurately', () => {
    const n = normalDist(1, 2);
    const p = poissonDist(3);
    const mvn = multivariateNormal(
      [0, 0],
      [
        [1, 0],
        [0, 1],
      ]
    );

    expect(isDistribution(n)).toBe(true);
    expect(isDistribution(null)).toBe(false);
    expect(isDistribution({})).toBe(false);

    expectClose(pdf(n, 1), n.pdf(1), 1e-14);
    expect(pdf(n, [0, 1, 2])).toEqual([n.pdf(0), n.pdf(1), n.pdf(2)]);
    expect(pdf(n, new Float64Array([0, 1]))).toEqual([n.pdf(0), n.pdf(1)]);
    expectClose(pdf(mvn, [0, 0]), mvn.pdf([0, 0]), 1e-14);
    expectClose(logpdf(mvn, [0, 0]), mvn.logpdf([0, 0]), 1e-14);

    expectClose(pmf(p, 3), p.pmf(3), 1e-14);
    expectClose(logpdf(n, 1), n.logpdf(1), 1e-14);
    expectClose(logpmf(p, 3), p.logpmf(3), 1e-14);
    expectClose(cdf(n, 1), 0.5, 1e-14);
    expectClose(logcdf(n, 1), -Math.LN2, 1e-14);
    expectClose(inverseCDF(n, 0.5), 1, 1e-14);
    expectClose(sf(n, 21), normalDist(0, 1).sf(10), 1e-11);
    expectClose(ccdf(n, 21), normalDist(0, 1).sf(10), 1e-11);
    expectClose(survivalFunction(n, 21), normalDist(0, 1).sf(10), 1e-11);
    expectClose(logsf(n, 21), normalDist(0, 1).logsf(10), 1e-11);
    expectClose(logccdf(n, 21), normalDist(0, 1).logsf(10), 1e-11);
    expectClose(isf(n, 0.5), 1, 1e-12);
    expectClose(iccdf(n, 0.5), 1, 1e-12);
    expectClose(inverseSurvivalFunction(n, 0.5), 1, 1e-12);
    expectClose(ilogcdf(n, -Math.LN2), 1, 1e-12);
    expectClose(ilogccdf(n, -Math.LN2), 1, 1e-12);
    expectClose(hazardFunction(exponentialDist(2), 5), 2, 1e-12);

    const sample = [0.5, 1.0, 2.5];
    expectClose(logLikelihood(n, sample), n.logLikelihood(sample), 1e-14);
    expectClose(likelihood(n, sample), Math.exp(n.logLikelihood(sample)), 1e-12);
    expectClose(nnlf(n, sample), -n.logLikelihood(sample), 1e-14);

    const cf = characteristicFunction(n, 0.5);
    expectClose(cf.re, Math.cos(0.5) * Math.exp(-0.5), 1e-12);
    expectClose(cf.im, Math.sin(0.5) * Math.exp(-0.5), 1e-12);
    expectClose(momentGeneratingFunction(n, 0.2), Math.exp(0.2 + 0.08), 1e-12);
    expectClose(centralMomentGeneratingFunction(n, 0.2), Math.exp(0.08), 1e-12);
    expectClose(factorialMomentGeneratingFunction(p, 1.5), Math.exp(1.5), 1e-12);
    expectClose(cumulant(n, 1), 1, 1e-12);
    expectClose(cumulant(n, 2), 4, 1e-12);
    expectClose(cumulant(n, 3), 0, 1e-12);
  });

  it('rarerProbability matches symmetric, monotone, asymmetric continuous, and discrete distributions', () => {
    // Symmetric Normal(0, 1): P(f(X) <= f(z)) = 2 * sf(|z|)
    const stdNorm = normalDist(0, 1);
    expectClose(rarerProbability(stdNorm, 1.96), 2 * stdNorm.sf(1.96), 1e-10);
    expectClose(rarerProbability(stdNorm, -1.96), 2 * stdNorm.sf(1.96), 1e-10);
    expectClose(rarerProbability(stdNorm, 0), 1, 1e-12);

    // Monotone decreasing Exponential(2): P(f(X) <= f(x)) = sf(x) = exp(-2x)
    expectClose(rarerProbability(exponentialDist(2), 1.5), Math.exp(-3), 1e-12);

    // Skewed interior-mode Gamma(3, 1): mode = 2
    const g = gammaDist(3, 1);
    const rpHi = rarerProbability(g, 5);
    expect(rpHi).toBeGreaterThan(g.sf(5));
    expect(rpHi).toBeLessThan(1);
    const rpLo = rarerProbability(g, 0.5);
    expect(rpLo).toBeGreaterThan(g.cdf(0.5));
    expect(rpLo).toBeLessThan(1);

    // Discrete Binomial(4, 0.5): pmf = [1/16, 4/16, 6/16, 4/16, 1/16]
    const b = binomialDist(4, 0.5);
    expectClose(rarerProbability(b, 0), 2 / 16, 1e-12);
    expectClose(rarerProbability(b, 1), 10 / 16, 1e-12);
    expectClose(rarerProbability(b, 2), 1, 1e-12);
  });
});

describe('STAT-1 (#1676): Expectation, Probability, Distributed, Conditioned', () => {
  it('computes exact and numerical expectations and probabilities with conditioning', () => {
    const n = normalDist(2, 3);
    const spec = distributed('x', n);

    expectClose(
      expectation((x) => x * x, spec),
      2 * 2 + 3 * 3,
      1e-7
    );
    expectClose(
      nExpectation((x) => x, spec, { method: 'quad' }),
      2,
      1e-7
    );
    const mcE = nExpectation((x) => x, spec, { method: 'monteCarlo', samples: 30_000, seed: 42 });
    expect(Math.abs(mcE - 2)).toBeLessThan(0.08);

    // Structured interval and inequality events use exact cdf/sf
    expectClose(probability([2, 5], n), n.cdf(5) - n.cdf(2), 1e-12);
    expectClose(probability({ gt: 32 }, normalDist(2, 3)), normalDist(0, 1).sf(10), 1e-10);
    expectClose(probability({ lte: 2 }, n), 0.5, 1e-12);
    expectClose(probability({ eq: 2 }, n), 0, 1e-14);
    expectClose(probability({ eq: 3 }, poissonDist(3)), poissonDist(3).pmf(3), 1e-14);
    expectClose(
      probability([1, 4], poissonDist(3)),
      poissonDist(3).cdf(4) - poissonDist(3).cdf(0),
      1e-12
    );
    expectClose(
      probability({ gte: 2, lt: 5 }, poissonDist(3)),
      poissonDist(3).cdf(4) - poissonDist(3).cdf(1),
      1e-12
    );

    // Conditioned probability P(X > 1 | X > 0) for Exp(1) == exp(-1) by memorylessness!
    const exp1 = exponentialDist(1);
    expectClose(probability(conditioned({ gt: 1 }, { gt: 0 }), exp1), Math.exp(-1), 1e-6);
    expectClose(probability({ gt: 2 }, conditioned(exp1, { gt: 1 })), Math.exp(-1), 1e-6);

    // Conditioned expectation E[X | X in [0, 1]] for Uniform(0, 4) == 0.5
    expectClose(
      expectation((x) => x, conditioned(uniformDist(0, 4), [0, 1])),
      0.5,
      1e-7
    );
    expectClose(
      expectation((x) => x, conditioned(exp1, { gt: 2 })),
      3,
      1e-5
    );

    const mcP = nProbability({ gt: 0 }, normalDist(0, 1), {
      method: 'monteCarlo',
      samples: 20_000,
      seed: 9,
    });
    expect(Math.abs(mcP - 0.5)).toBeLessThan(0.02);
  });
});

describe('STAT-1 (#1676): MomentConvert, ParameterAssumptions, fitLocScale', () => {
  it('momentConvert transforms accurately between raw, central, cumulant, and factorial moments', () => {
    // Poisson(lambda = 3):
    // factorial moments: lambda^k = [3, 9, 27, 81]
    // cumulants: all equal lambda = [3, 3, 3, 3]
    // raw moments: Bell polynomials at 3 = [3, 12, 57, 309]
    // central moments: [0, 3, 3, 30]
    const raw = [3, 12, 57, 309];
    const central = [0, 3, 3, 30];
    const cumulants = [3, 3, 3, 3];
    const factorial = [3, 9, 27, 81];

    expect(momentConvert(raw, 'raw', 'central')).toEqual(central);
    expect(momentConvert(central, 'central', 'raw', { mean: 3 })).toEqual(raw);
    expect(momentConvert(raw, 'raw', 'cumulant')).toEqual(cumulants);
    expect(momentConvert(cumulants, 'cumulant', 'raw')).toEqual(raw);
    expect(momentConvert(raw, 'raw', 'factorial')).toEqual(factorial);
    expect(momentConvert(factorial, 'factorial', 'raw')).toEqual(raw);
    expect(momentConvert(factorial, 'factorial', 'cumulant')).toEqual(cumulants);
    expect(momentConvert(central, 'central', 'cumulant', { mean: 3 })).toEqual(cumulants);
    expect(momentConvert(raw, 'raw', 'raw')).toEqual(raw);
  });

  it('distributionParameterAssumptions and distributionParameterQ validate all families', () => {
    const normA = distributionParameterAssumptions('normal');
    expect(normA.family).toBe('normal');
    expect(normA.parameters.length).toBe(2);
    expect(distributionParameterQ('normal', [0, 1])).toBe(true);
    expect(distributionParameterQ('normal', [0, -1])).toBe(false);
    expect(distributionParameterQ('normal', { mu: 2, sigma: 3 })).toBe(true);
    expect(distributionParameterQ('uniform', [1, 5])).toBe(true);
    expect(distributionParameterQ('uniform', [5, 1])).toBe(false);
    expect(distributionParameterQ('triangular', [0, 2, 5])).toBe(true);
    expect(distributionParameterQ('triangular', [0, 6, 5])).toBe(false);
    expect(distributionParameterQ('hypergeometric', [20, 10, 5])).toBe(true);
    expect(distributionParameterQ('hypergeometric', [20, 25, 5])).toBe(false);
    expect(distributionParameterQ('discreteUniform', [1, 6])).toBe(true);
    expect(distributionParameterQ('discreteUniform', [6, 1])).toBe(false);
    expect(distributionParameterQ('binomial', [10, 0.5])).toBe(true);
    expect(distributionParameterQ('binomial', [10.5, 0.5])).toBe(false);
    expect(distributionParameterQ('negativeBinomial', [5, 0.5])).toBe(true);
    expect(distributionParameterQ('negativeBinomial', [0, 0.5])).toBe(false);
    expect(distributionParameterQ('unknownFamily', [1])).toBe(false);
  });

  it('fitLocScale estimates loc & scale via method of moments and heavy-tail fallback', () => {
    const sample = [10, 12, 14, 16, 18, 20];
    const r = fitLocScale('normal', sample);
    expectClose(r.loc, 15, 1e-12);
    expectClose(r.scale, Math.sqrt(35 / 3), 1e-12);

    const rObj = fitLocScale(exponentialDist(1), sample);
    expectClose(rObj.scale, Math.sqrt(35 / 3), 1e-12);
    expectClose(rObj.loc, 15 - rObj.scale, 1e-12);

    // Heavy-tail fallback for Cauchy / t(1) (infinite mean/var)
    const rCauchy = fitLocScale(tDist(1), sample);
    expectClose(rCauchy.loc, 15, 1e-12);
    expect(rCauchy.scale).toBeGreaterThan(0);
  });
});
