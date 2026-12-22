import { describe, it, expect } from 'vitest';
import {
  normalDist,
  exponentialDist,
  poissonDist,
  withLocScale,
  rvContinuous,
  rvDiscrete,
  rvHistogram,
  mixtureDist,
  transformedDist,
  truncatedDist,
  censoredDist,
  smoothKernelDistribution,
  CensoredData,
  survivalModelFit,
  coxModelFit,
  Covariance,
  covarianceFunction,
  pointDensity,
  ripleyK,
  spatialRandomnessTest,
  pdf,
  cdf,
  sf,
  isf,
  characteristicFunction,
  momentGeneratingFunction,
  centralMomentGeneratingFunction,
  factorialMomentGeneratingFunction,
  rarerProbability,
  distributed,
  conditioned,
  expectation,
  nExpectation,
  probability,
  nProbability,
  momentConvert,
  distributionParameterAssumptions,
  fitLocScale,
  BootstrapMethod,
  PermutationMethod,
  MonteCarloMethod,
  monteCarloTest,
  locationEquivalenceTest,
  setRandomGeneratorState,
  blockRandom,
  birnbaumImportance,
  trainClassifier,
  fitDistribution,
  entropy,
  median,
  mode,
  mean,
  std,
  variance,
} from '../../src/analysis.js';

function callRaw(fn: (...args: never[]) => unknown, ...args: unknown[]): unknown {
  return Reflect.apply(fn, undefined, args);
}

describe('STAT-1 (#1676): Edge cases, NaN/Inf handling, error types, and non-shadowing invariants', () => {
  it('preserves existing sample free functions (entropy, median, mode, mean, std, variance)', () => {
    expect(entropy([0.5, 0.5])).toBeCloseTo(1, 12);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(mode([1, 2, 2, 3])).toEqual([2]);
    expect(mean([1, 2, 3])).toBe(2);
    expect(std([2, 4, 4, 4, 5, 5, 7, 9], 'uncorrected')).toBe(2);
    expect(variance([2, 4, 4, 4, 5, 5, 7, 9], 'uncorrected')).toBe(4);
  });

  it('handles NaN and ±Infinity cleanly on distribution methods', () => {
    const n = normalDist(0, 1);
    expect(Number.isNaN(n.pdf(NaN))).toBe(true);
    expect(Number.isNaN(n.logpdf(NaN))).toBe(true);
    expect(Number.isNaN(n.cdf(NaN))).toBe(true);
    expect(Number.isNaN(n.sf(NaN))).toBe(true);
    expect(Number.isNaN(n.logsf(NaN))).toBe(true);
    expect(Number.isNaN(n.quantile(NaN))).toBe(true);
    expect(Number.isNaN(n.isf(NaN))).toBe(true);
    expect(Number.isNaN(n.ilogcdf(NaN))).toBe(true);
    expect(Number.isNaN(n.ilogccdf(NaN))).toBe(true);
    expect(n.cdf(-Infinity)).toBe(0);
    expect(n.cdf(Infinity)).toBe(1);
    expect(n.sf(-Infinity)).toBe(1);
    expect(n.sf(Infinity)).toBe(0);
    expect(n.quantile(0)).toBe(-Infinity);
    expect(n.quantile(1)).toBe(Infinity);
    expect(n.isf(0)).toBe(Infinity);
    expect(n.isf(1)).toBe(-Infinity);
    expect(n.quantile(-0.1)).toBe(-Infinity);
    expect(n.quantile(1.1)).toBe(Infinity);
    expect(Number.isNaN(n.isf(-0.1))).toBe(true);
    expect(Number.isNaN(n.isf(1.1))).toBe(true);
    expect(Number.isNaN(n.ilogcdf(0.1))).toBe(true);
    expect(Number.isNaN(n.ilogccdf(0.1))).toBe(true);
    expect(Number.isNaN(rarerProbability(n, NaN))).toBe(true);

    const e = exponentialDist(1);
    expect(e.pdf(-1)).toBe(0);
    expect(e.logpdf(-1)).toBe(-Infinity);
    expect(e.cdf(-1)).toBe(0);
    expect(e.sf(-1)).toBe(1);
    expect(e.logsf(-1)).toBe(0);
    expect(e.quantile(0)).toBe(0);
    expect(e.quantile(1)).toBe(Infinity);

    const p = poissonDist(3);
    expect(p.pmf(-1)).toBe(0);
    expect(p.pmf(1.5)).toBe(0);
    expect(p.logpmf(1.5)).toBe(-Infinity);
    expect(p.cdf(-1)).toBe(0);
    expect(p.sf(-1)).toBe(1);
  });

  it('throws clear TypeError / RangeError on invalid types, empty inputs, and out-of-domain params', () => {
    const n = normalDist(0, 1);

    // Invalid loc/scale and interval confidence
    expect(() => withLocScale(n, 0, 0)).toThrow(RangeError);
    expect(() => withLocScale(n, NaN, 1)).toThrow(RangeError);
    expect(n.interval(-0.1).every(Number.isNaN)).toBe(true);
    expect(n.interval(1.1).every(Number.isNaN)).toBe(true);
    expect(() => n.moment(-1)).toThrow(RangeError);
    expect(() => n.lmoment(0)).toThrow(RangeError);
    expect(() => n.cumulant(0)).toThrow(RangeError);

    // Generic dispatcher wrong types
    expect(() => callRaw(pdf, 'not-a-dist', 0)).toThrow(TypeError);
    expect(() => callRaw(cdf, null, 0)).toThrow(TypeError);
    expect(() => callRaw(sf, n, 'bad-x')).toThrow(TypeError);
    expect(() => callRaw(isf, n, [0.5, 'bad'])).toThrow(TypeError);
    expect(() => callRaw(characteristicFunction, n, 'bad')).toThrow(TypeError);
    expect(() => callRaw(momentGeneratingFunction, n, 'bad')).toThrow(TypeError);
    expect(() => callRaw(centralMomentGeneratingFunction, n, 'bad')).toThrow(TypeError);
    expect(() => callRaw(factorialMomentGeneratingFunction, n, 'bad')).toThrow(TypeError);
    expect(() => callRaw(rarerProbability, n, 'bad')).toThrow(TypeError);

    // Expectation / probability / conditioning wrong types
    expect(() => callRaw(distributed, '', n)).toThrow(TypeError);
    expect(() => callRaw(distributed, 'x', {})).toThrow(TypeError);
    expect(() => callRaw(conditioned, null, { gt: 0 })).toThrow(TypeError);
    expect(() => callRaw(expectation, 'not-fn', n)).toThrow(TypeError);
    expect(() => callRaw(nExpectation, (x: number) => x, n, { method: 'bad' })).toThrow(TypeError);
    expect(() => callRaw(nProbability, { gt: 0 }, n, { method: 'bad' })).toThrow(TypeError);
    expect(() => callRaw(probability, [1, 2, 3], n)).toThrow(RangeError);

    // Derived & composite errors
    expect(() => rvContinuous({ support: [0, 1] })).toThrow(TypeError);
    expect(() => rvContinuous({ pdf: () => 1, support: [1, 0] })).toThrow(RangeError);
    expect(() => rvDiscrete({ values: [], probs: [] })).toThrow(RangeError);
    expect(() => rvHistogram({ counts: [1, 2], edges: [0, 1] })).toThrow(RangeError);
    expect(() => mixtureDist([], [])).toThrow(RangeError);
    expect(() => mixtureDist([n, n], [-1, 2])).toThrow(RangeError);
    expect(() => truncatedDist(n, 2, 1)).toThrow(RangeError);
    expect(() => censoredDist(n, 2, 1)).toThrow(RangeError);
    expect(() => smoothKernelDistribution([])).toThrow(RangeError);
    expect(() =>
      transformedDist(n, { forward: (x) => x, inverse: (y) => y, support: [1, 0] })
    ).toThrow(RangeError);

    // Survival & spatial errors
    expect(() => CensoredData.rightCensored([1, 2], [true])).toThrow(RangeError);
    expect(() => survivalModelFit([], [])).toThrow(RangeError);
    expect(() => coxModelFit([1, 2], [0, 0], [[1], [2]])).toThrow(RangeError);
    expect(() => Covariance.fromDiagonal([])).toThrow(RangeError);
    expect(() => Covariance.fromDiagonal([-1, 2])).toThrow(RangeError);
    expect(() => callRaw(covarianceFunction, 'unknownKernel')).toThrow(TypeError);
    expect(() => pointDensity([])).toThrow(RangeError);
    expect(() =>
      ripleyK(
        [[0, 0]],
        [1],
        [
          [0, 1],
          [0, 1],
        ]
      )
    ).toThrow(RangeError);
    expect(() =>
      spatialRandomnessTest(
        [[0, 0]],
        [
          [0, 1],
          [0, 1],
        ]
      )
    ).toThrow(RangeError);

    // Resampling, moments, fitting, PRNG, reliability, classifier errors
    expect(momentConvert([], 'raw', 'central')).toEqual([]);
    expect(() => callRaw(momentConvert, [1], 'bad', 'central')).toThrow(TypeError);
    expect(() => distributionParameterAssumptions('nonexistent')).toThrow(RangeError);
    expect(() => fitLocScale('normal', [])).toThrow(RangeError);
    expect(() => new BootstrapMethod({ nResamples: 0 })).toThrow(RangeError);
    expect(() => Reflect.construct(BootstrapMethod, [{ method: 'bad' }])).toThrow(TypeError);
    expect(() => new PermutationMethod({ nResamples: 0 })).toThrow(RangeError);
    expect(() => new MonteCarloMethod({ nResamples: 0 })).toThrow(RangeError);
    expect(() => monteCarloTest([], (x) => x[0], n)).toThrow(RangeError);
    expect(() => locationEquivalenceTest([[1, 2]])).toThrow(RangeError);
    expect(() =>
      setRandomGeneratorState({ algorithm: 'xoshiro128**', state: [0, 0, 0, 0] })
    ).toThrow(RangeError);
    expect(() => callRaw(setRandomGeneratorState, null)).toThrow(TypeError);
    expect(() => callRaw(blockRandom, 'not-a-fn')).toThrow(TypeError);
    expect(() => birnbaumImportance({ type: 'series' }, [])).toThrow(RangeError);
    expect(() => birnbaumImportance({ type: 'series' }, [1.5])).toThrow(RangeError);
    expect(() => trainClassifier([], [])).toThrow(RangeError);
    expect(() => fitDistribution('normal', [])).toThrow(Error);
    expect(() => fitDistribution('uniform', [3, 3, 3])).toThrow(RangeError);
    expect(() => fitDistribution('normal', new CensoredData({}))).toThrow(RangeError);
  });
});
