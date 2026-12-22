import { describe, it, expect } from 'vitest';
import oracle from './oracle-data/stat-1676-oracle-ref.json' with { type: 'json' };
import { bignumber } from '@danielsimonjr/mathts-core';
import {
  fitDistribution,
  CensoredData,
  quantileSeq,
  normalDist,
  bootstrapCI,
  permutationTest,
  BootstrapMethod,
  PermutationMethod,
  MonteCarloMethod,
  monteCarloTest,
  locationEquivalenceTest,
  getRandomGeneratorState,
  setRandomGeneratorState,
  randomStateDraw,
  blockRandom,
  birnbaumImportance,
  trainClassifier,
  ClassifierFunction,
} from '../../src/analysis.js';
import {
  assertQuantileParams,
  quantilePlanFromParams,
  NUMBER_ARITH,
  type QuantileParams,
} from '../../src/quantile-numpy-methods.js';

function expectClose(actual: number, expected: number, relTol = 1e-5, absTol = 1e-7): void {
  const diff = Math.abs(actual - expected);
  expect(diff).toBeLessThanOrEqual(Math.max(absTol, relTol * Math.abs(expected)));
}

describe('STAT-1 (#1676): fitDistribution extended families & CensoredData MLE vs SciPy 1.18.1', () => {
  const s = oracle.fits.samples;

  it('matches SciPy 1.18.1 MLE fits across continuous and discrete families', () => {
    const w = fitDistribution('weibull', s.weibull);
    expectClose(w.params.k, oracle.fits.weibull.k, 1e-4);
    expectClose(w.params.lambda, oracle.fits.weibull.lambda, 1e-4);

    const g = fitDistribution('gumbel', s.gumbel);
    expectClose(g.params.mu, oracle.fits.gumbel.mu, 1e-4);
    expectClose(g.params.beta, oracle.fits.gumbel.beta, 1e-4);

    const b = fitDistribution('beta', s.beta);
    expectClose(b.params.alpha, oracle.fits.beta.alpha, 1e-3);
    expectClose(b.params.beta, oracle.fits.beta.beta, 1e-3);

    const p = fitDistribution('pareto', s.pareto);
    expectClose(p.params.b, oracle.fits.pareto.b, 1e-6);
    expectClose(p.params.xm, oracle.fits.pareto.xm, 1e-12);

    const r = fitDistribution('rayleigh', s.rayleigh);
    expectClose(r.params.sigma, oracle.fits.rayleigh.sigma, 1e-6);

    const ig = fitDistribution('invgauss', s.invgauss);
    expectClose(ig.params.mu, oracle.fits.invgauss.mu, 1e-6);
    expectClose(ig.params.lambda, oracle.fits.invgauss.lambda, 1e-5);

    const lap = fitDistribution('laplace', s.laplace);
    expectClose(lap.params.loc, oracle.fits.laplace.loc, 1e-10);
    expectClose(lap.params.scale, oracle.fits.laplace.scale, 1e-10);

    const cau = fitDistribution('cauchy', s.cauchy);
    expectClose(cau.params.loc, oracle.fits.cauchy.loc, 1e-3);
    expectClose(cau.params.scale, oracle.fits.cauchy.scale, 1e-3);

    const log = fitDistribution('logistic', s.logistic);
    expectClose(log.params.loc, oracle.fits.logistic.loc, 1e-3);
    expectClose(log.params.scale, oracle.fits.logistic.scale, 1e-3);

    const chi = fitDistribution('chi2', s.chi2);
    expectClose(chi.params.df, oracle.fits.chi2.df, 1e-5);

    const st = fitDistribution('t', s.t);
    expectClose(st.params.loc, oracle.fits.t.loc, 1e-2);
    expectClose(st.params.scale, oracle.fits.t.scale, 1e-2);
    expect(st.params.df).toBeGreaterThan(0);

    // Uniform, geometric, bernoulli, binomial, nbinom, triangular
    const unif = fitDistribution('uniform', [2, 5, 3, 8]);
    expect(unif.params).toEqual({ a: 2, b: 8 });

    const geom = fitDistribution('geometric', [1, 2, 1, 4, 2]);
    expectClose(geom.params.p, 0.5, 1e-12);

    const bern = fitDistribution('bernoulli', [0, 1, 1, 0, 1]);
    expectClose(bern.params.p, 0.6, 1e-12);

    const bin = fitDistribution('binomial', [2, 3, 5, 2, 3]);
    expect(bin.params.n).toBe(5);
    expectClose(bin.params.p, 0.6, 1e-12);

    const nb = fitDistribution('nbinom', [0, 1, 2, 5, 8, 12, 3, 1]);
    expect(nb.params.r).toBeGreaterThan(0);
    expect(nb.params.p).toBeGreaterThan(0);
    expect(nb.params.p).toBeLessThan(1);

    const tri = fitDistribution('triangular', [1.2, 2.0, 2.3, 2.5, 3.0, 3.8, 4.9]);
    expect(tri.params.a).toBeLessThan(tri.params.c);
    expect(tri.params.c).toBeLessThan(tri.params.b);
  });

  it('fits CensoredData via MLE matching SciPy 1.18.1', () => {
    const ce = new CensoredData({
      uncensored: oracle.fits.censoredExpon.uncensored,
      right: oracle.fits.censoredExpon.right,
    });
    const fitExp = fitDistribution('exponential', ce);
    expectClose(fitExp.params.lambda, oracle.fits.censoredExpon.lambda, 1e-10);

    const cn = new CensoredData({
      uncensored: oracle.fits.censoredNorm.uncensored,
      right: oracle.fits.censoredNorm.right,
    });
    const fitNorm = fitDistribution('normal', cn);
    expectClose(fitNorm.params.mean, oracle.fits.censoredNorm.mean, 1e-3);
    expectClose(fitNorm.params.std, oracle.fits.censoredNorm.std, 1e-3);

    // Other censored families run cleanly
    const cPos = new CensoredData({
      uncensored: [1, 2, 3, 4],
      left: [0.5],
      right: [6],
      interval: [[2, 3]],
    });
    expect(Number.isFinite(fitDistribution('weibull', cPos).logLikelihood)).toBe(true);
    expect(Number.isFinite(fitDistribution('lognormal', cPos).logLikelihood)).toBe(true);
    expect(Number.isFinite(fitDistribution('gamma', cPos).logLikelihood)).toBe(true);
    expect(Number.isFinite(fitDistribution('rayleigh', cPos).logLikelihood)).toBe(true);
    expect(Number.isFinite(fitDistribution('gumbel', cPos).logLikelihood)).toBe(true);
    expect(Number.isFinite(fitDistribution('uniform', cPos).logLikelihood)).toBe(true);
    expect(Number.isFinite(fitDistribution('t', cPos).logLikelihood)).toBe(true);
    expect(Number.isFinite(fitDistribution('exponential', cPos).logLikelihood)).toBe(true);
  });
});

describe('STAT-1 (#1676): Quantile Wolfram {{a, b}, {c, d}} form (Row 7)', () => {
  const data = [10, 20, 30, 40, 50, 60];
  const mat = [
    [1, 3, 5, 7],
    [2, 4, 6, 8],
  ];

  it('matches exact Wolfram Quantile[data, p, {{a, b}, {c, d}}] identities', () => {
    // Inverse empirical CDF {{0, 0}, {1, 0}} == inverted_cdf
    const invCdf: QuantileParams = [
      [0, 0],
      [1, 0],
    ];
    expect(quantileSeq(data, 0.5, invCdf)).toBe(30);
    expect(quantileSeq(data, 0.51, invCdf)).toBe(40);
    expect(quantileSeq(data, 0.0, invCdf)).toBe(10);
    expect(quantileSeq(data, 1.0, invCdf)).toBe(60);

    // Hydrologist / Hazen {{1/2, 0}, {0, 1}}
    const hazen: QuantileParams = [
      [0.5, 0],
      [0, 1],
    ];
    expect(quantileSeq(data, 0.5, { params: hazen })).toBe(35);
    expect(quantileSeq(data, [0.25, 0.5, 0.75], hazen)).toEqual([20, 35, 50]);
    expect(quantileSeq(data, [0.25, 0.75], { params: hazen, sorted: true })).toEqual([20, 50]);

    // Nearest-element floor rule {{1/2, 0}, {0, 0}} (gamma === 0 path)
    expect(
      quantileSeq(data, 0.4, [
        [0.5, 0],
        [0, 0],
      ])
    ).toBe(20);

    // Linear {{1, -1}, {0, 1}} matches default linear
    const linearParams: QuantileParams = [
      [1, -1],
      [0, 1],
    ];
    expectClose(
      Number(quantileSeq(data, 0.3, linearParams)),
      Number(quantileSeq(data, 0.3, 'linear')),
      1e-12
    );

    // Weibull {{0, 1}, {0, 1}} matches weibull
    expectClose(
      Number(
        quantileSeq(data, 0.4, [
          [0, 1],
          [0, 1],
        ])
      ),
      Number(quantileSeq(data, 0.4, 'weibull')),
      1e-12
    );

    // Dimension overloads (scalar prob + prob collection)
    expect(quantileSeq(mat, 0.5, invCdf, 1)).toEqual([3, 4]);
    expect(quantileSeq(mat, [0.25, 0.75], invCdf, 1)).toEqual([
      [1, 5],
      [2, 6],
    ]);

    // BigNumber probability and bigint data with Wolfram params
    expect(String(quantileSeq([1, 2, 3, 4], bignumber(0.5), hazen))).toBe('2.5');
    expect(String(quantileSeq([10n, 20n, 30n, 40n], 0.5, hazen))).toBe('25');

    // Direct helper validation & boundary checks (full coverage of quantile-numpy-methods.ts)
    expect(() => assertQuantileParams([1, 2])).toThrow(TypeError);
    expect(() =>
      assertQuantileParams([
        [1, NaN],
        [0, 1],
      ])
    ).toThrow(RangeError);
    expect(() => quantilePlanFromParams(hazen, 0, 0.5, NUMBER_ARITH)).toThrow(Error);
    expect(() => quantilePlanFromParams(hazen, 4, -0.1, NUMBER_ARITH)).toThrow(Error);
    expect(() => quantilePlanFromParams(hazen, 4, 1.1, NUMBER_ARITH)).toThrow(Error);
  });
});

describe('STAT-1 (#1676): Resampling methods, LocationEquivalence, RandomState, Reliability & Classifier', () => {
  it('BootstrapMethod (percentile, basic, BCa) and PermutationMethod (independent, samples, pairings)', () => {
    const sample = [1.2, 2.5, 3.1, 3.8, 4.4, 5.2, 6.0, 7.1, 8.3, 10.5];
    const meanFn = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;

    const mBca = new BootstrapMethod({ nResamples: 500, method: 'BCa', seed: 11 });
    const ciBca = bootstrapCI(sample, meanFn, mBca);
    expect(ciBca.lower).toBeLessThan(ciBca.estimate);
    expect(ciBca.upper).toBeGreaterThan(ciBca.estimate);

    const ciBasic = bootstrapCI(sample, meanFn, { method: 'basic', resamples: 500, seed: 11 });
    expect(ciBasic.lower).toBeLessThan(ciBasic.estimate);
    expect(ciBasic.upper).toBeGreaterThan(ciBasic.estimate);

    const ciOptMethod = bootstrapCI(sample, meanFn, {
      confidence: 0.9,
      method: new BootstrapMethod({ nResamples: 400, method: 'percentile', seed: 11 }),
    });
    expect(ciOptMethod.confidence).toBe(0.9);
    expect(ciOptMethod.lower).toBeLessThan(ciOptMethod.upper);

    // PermutationMethod across all 3 schemes
    const a = [1, 2, 3, 4, 5, 6];
    const b = [10, 11, 12, 13, 14, 15];
    const diffMean = (x: number[], y: number[]) => meanFn(x) - meanFn(y);

    const pInd = permutationTest(
      a,
      b,
      diffMean,
      new PermutationMethod({ nResamples: 400, seed: 7 })
    );
    expect(pInd.pValue).toBeLessThan(0.05);

    const pSamp = permutationTest(a, b, diffMean, {
      method: new PermutationMethod({ nResamples: 400, permutationType: 'samples', seed: 7 }),
      alternative: 'less',
    });
    expect(pSamp.pValue).toBeLessThan(0.05);

    const pPair = permutationTest(
      a,
      b,
      (x, y) => {
        let s = 0;
        for (let i = 0; i < x.length; i++) s += x[i] * y[i];
        return s;
      },
      { permutationType: 'pairings', resamples: 400, seed: 7, alternative: 'greater' }
    );
    expect(pPair.pValue).toBeLessThan(0.05);

    // MonteCarloMethod + monteCarloTest
    const mc = monteCarloTest(
      [3.1, 3.5, 4.0, 4.2, 3.8],
      meanFn,
      normalDist(0, 1),
      new MonteCarloMethod({ nResamples: 500, seed: 13 }),
      { alternative: 'greater' }
    );
    expect(mc.pValue).toBeLessThan(0.01);
    expect(mc.nullDistribution.length).toBe(500);

    const mcCustom = monteCarloTest(
      [0.9, 0.95, 0.92, 0.98],
      meanFn,
      new MonteCarloMethod({
        nResamples: 300,
        seed: 19,
        rvs: (n, rng) => Float64Array.from({ length: n }, () => rng()),
      })
    );
    expect(mcCustom.pValue).toBeLessThan(0.05);
  });

  it('locationEquivalenceTest handles auto selection and explicit methods', () => {
    const g1 = [1.0, 1.2, 1.4, 1.5, 1.6, 1.8, 2.0, 2.1, 2.3];
    const g2 = [5.0, 5.2, 5.4, 5.5, 5.6, 5.8, 6.0, 6.1, 6.3];
    const g3 = [9.0, 9.2, 9.4, 9.5, 9.6, 9.8, 10.0, 10.1, 10.3];

    const auto2 = locationEquivalenceTest([g1, g2]);
    expect(auto2.reject).toBe(true);
    expect(['tTest', 'mannWhitney']).toContain(auto2.method);

    const auto3 = locationEquivalenceTest([g1, g2, g3]);
    expect(auto3.reject).toBe(true);
    expect(['anova', 'kruskalWallis']).toContain(auto3.method);

    expect(locationEquivalenceTest([g1, g2], { method: 'tTest' }).pValue).toBeLessThan(1e-6);
    expect(locationEquivalenceTest([g1, g2], { method: 'mannWhitney' }).pValue).toBeLessThan(1e-3);
    expect(locationEquivalenceTest([g1, g2, g3], { method: 'anova' }).pValue).toBeLessThan(1e-6);
    expect(locationEquivalenceTest([g1, g2, g3], { method: 'kruskalWallis' }).pValue).toBeLessThan(
      1e-3
    );
  });

  it('$RandomGeneratorState and blockRandom save, restore, and isolate PRNG streams bit-for-bit', () => {
    setRandomGeneratorState(12345);
    const snap = getRandomGeneratorState();
    const seq1 = [randomStateDraw(), randomStateDraw(), randomStateDraw()];
    setRandomGeneratorState(snap);
    const seq2 = [randomStateDraw(), randomStateDraw(), randomStateDraw()];
    expect(seq2).toEqual(seq1);

    // blockRandom isolates inner draws without perturbing outer stream
    setRandomGeneratorState(snap);
    const first = randomStateDraw();
    const inner = blockRandom((rng) => [rng(), rng()], { seed: 'isolated' });
    const innerRepeat = blockRandom((rng) => [rng(), rng()], { seed: 'isolated' });
    expect(innerRepeat).toEqual(inner);
    const second = randomStateDraw();
    expect(first).toBe(seq1[0]);
    expect(second).toBe(seq1[1]);
  });

  it('birnbaumImportance matches SymPy 1.14 exact partial derivatives', () => {
    const probs = [0.9, 0.8, 0.7];
    const imp = birnbaumImportance({ type: 'kOutOfN', k: 2 }, probs);
    for (let i = 0; i < 3; i++) {
      expectClose(imp[i], oracle.birnbaum2of3[i], 1e-12);
    }
    expectClose(
      birnbaumImportance({ type: 'kOutOfN', k: 2 }, probs, 0),
      oracle.birnbaum2of3[0],
      1e-12
    );
    // Series: I_B(i) = prod_{j != i} p_j
    expectClose(birnbaumImportance({ type: 'series' }, probs, 0), 0.8 * 0.7, 1e-12);
    // Parallel: I_B(i) = prod_{j != i} (1 - p_j)
    expectClose(birnbaumImportance({ type: 'parallel' }, probs, 0), 0.2 * 0.3, 1e-12);
    // Custom reliability function
    expectClose(
      birnbaumImportance((p) => p[0] * (1 - (1 - p[1]) * (1 - p[2])), probs, 0),
      1 - 0.2 * 0.3,
      1e-12
    );
  });

  it('trainClassifier / ClassifierFunction supports naiveBayes, lda, and knn', () => {
    const features = [
      [0.0, 0.1],
      [0.2, -0.1],
      [-0.1, 0.3],
      [0.1, 0.0],
      [5.0, 5.1],
      [5.2, 4.9],
      [4.8, 5.3],
      [5.1, 5.0],
    ];
    const labels = ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'];

    for (const method of ['naiveBayes', 'lda', 'knn'] as const) {
      const clf = trainClassifier(features, labels, { method, k: 3 });
      expect(clf).toBeInstanceOf(ClassifierFunction);
      expect(clf.predict([0.05, 0.05])).toBe('A');
      expect(clf.predict([5.05, 5.05])).toBe('B');
      expect(clf.accuracy(features, labels)).toBe(1);
      const probs = clf.probabilities([0.05, 0.05]);
      expectClose(probs.A + probs.B, 1, 1e-12);
      expect(probs.A).toBeGreaterThan(0.9);
      const top = clf.topProbabilities([5.05, 5.05], 1);
      expect(top[0].label).toBe('B');
    }
  });
});
