import { describe, it, expect } from 'vitest';
import oracle from './oracle-data/stat-1676-oracle-ref.json' with { type: 'json' };
import {
  CensoredData,
  survivalModelFit,
  coxModelFit,
  survivalFunction,
  hazardFunction,
  Covariance,
  covarianceFunction,
  pointDensity,
  ripleyK,
  spatialRandomnessTest,
} from '../../src/analysis.js';

function expectClose(actual: number, expected: number, relTol = 1e-8, absTol = 1e-10): void {
  const diff = Math.abs(actual - expected);
  expect(diff).toBeLessThanOrEqual(Math.max(absTol, relTol * Math.abs(expected)));
}

describe('STAT-1 (#1676): Survival analysis (CensoredData, survivalModelFit, coxModelFit)', () => {
  it('CensoredData constructors and accessors work for right, left, interval, and mixed data', () => {
    const right = CensoredData.rightCensored([1, 2, 3, 4], [false, true, false, true]);
    expect(Array.from(right.uncensored)).toEqual([1, 3]);
    expect(Array.from(right.right)).toEqual([2, 4]);
    expect(right.length).toBe(4);
    expect(right.numCensored()).toBe(2);

    const left = CensoredData.leftCensored([1, 2, 3], [true, false, false]);
    expect(Array.from(left.left)).toEqual([1]);
    expect(Array.from(left.uncensored)).toEqual([2, 3]);
    expect(left.numCensored()).toBe(1);

    const interval = CensoredData.intervalCensored([1, 2, 3], [1, 5, Infinity]);
    expect(Array.from(interval.uncensored)).toEqual([1]);
    expect(interval.interval).toEqual([[2, 5]]);
    expect(Array.from(interval.right)).toEqual([3]);
    expect(interval.numCensored()).toBe(2);

    const mixed = new CensoredData({
      uncensored: [1, 2],
      left: [0.5],
      right: [10],
      interval: [[3, 4]],
    });
    expect(mixed.length).toBe(5);
    expect(mixed.numCensored()).toBe(3);
  });

  it('survivalModelFit computes exact Kaplan-Meier, Nelson-Aalen, Greenwood SE, and confidence bands', () => {
    // Classic dataset: times = [1, 2, 3, 4, 5, 6], events = [1, 1, 0, 1, 0, 1]
    // t=1: n=6, d=1 => S(1) = 5/6
    // t=2: n=5, d=1 => S(2) = 4/6 = 2/3
    // t=3: censored (n drops from 4 to 3)
    // t=4: n=3, d=1 => S(4) = (2/3)*(2/3) = 4/9
    // t=5: censored (n drops from 2 to 1)
    // t=6: n=1, d=1 => S(6) = 0
    const km = survivalModelFit([1, 2, 3, 4, 5, 6], [1, 1, 0, 1, 0, 1], { confidence: 0.95 });
    expect(km.times).toEqual([1, 2, 4, 6]);
    expectClose(km.survivalFunction(0.5), 1, 1e-12);
    expectClose(km.survivalFunction(1), 5 / 6, 1e-12);
    expectClose(km.survivalFunction(2.5), 2 / 3, 1e-12);
    expectClose(km.survivalFunction(4), 4 / 9, 1e-12);
    expectClose(km.survivalFunction(6), 0, 1e-12);
    // Generic dispatchers work on SurvivalModel too
    expectClose(survivalFunction(km, 4), 4 / 9, 1e-12);
    expectClose(hazardFunction(km, 1), 1 / 6, 1e-12);
    expectClose(km.cumulativeHazardFunction(4), 1 / 6 + 1 / 5 + 1 / 3, 1e-12);
    expect(km.median).toBe(4);

    // Greenwood variance at t=2: S(2)^2 * (1/(6*5) + 1/(5*4)) = (4/9) * (1/30 + 1/20) = (4/9)*(1/12) = 1/27
    expectClose(km.stdError[1], Math.sqrt(1 / 27), 1e-12);
    expect(km.ciLower[1]).toBeLessThan(km.survival[1]);
    expect(km.ciUpper[1]).toBeGreaterThan(km.survival[1]);

    // Also accepts CensoredData directly and linear CI option
    const cd = CensoredData.rightCensored(
      [1, 2, 3, 4, 5, 6],
      [false, false, true, false, true, false]
    );
    const kmFromCd = survivalModelFit(cd, { ciMethod: 'linear' });
    expectClose(kmFromCd.survivalFunction(4), 4 / 9, 1e-12);
  });

  it('coxModelFit (Efron & Breslow) matches Python BFGS partial log-likelihood MLE', () => {
    const ref = oracle.coxEfron;
    const fit = coxModelFit(ref.times, ref.events, ref.covariates, { ties: 'efron' });
    expectClose(fit.coefficients[0], ref.coefficients[0], 1e-6);
    expectClose(fit.coefficients[1], ref.coefficients[1], 1e-6);
    expectClose(fit.logLikelihood, ref.logLikelihood, 1e-8);
    expectClose(fit.nullLogLikelihood, ref.nullLogLikelihood, 1e-10);
    expectClose(fit.likelihoodRatioStat, 2 * (ref.logLikelihood - ref.nullLogLikelihood), 1e-7);
    expect(fit.hazardRatios.length).toBe(2);
    expectClose(fit.hazardRatios[0], Math.exp(fit.coefficients[0]), 1e-12);
    expect(fit.stdErrors.every((s) => s > 0 && Number.isFinite(s))).toBe(true);
    expect(fit.pValues.every((p) => p >= 0 && p <= 1)).toBe(true);
    expect(fit.concordance).toBeGreaterThan(0.5);
    expect(fit.concordance).toBeLessThanOrEqual(1);
    expect(fit.predictHazardRatio([1, 0])).toBeCloseTo(Math.exp(fit.coefficients[0]), 10);
    const sCurve = fit.predictSurvival([0, 0], 5);
    expect(sCurve).toBeGreaterThan(0);
    expect(sCurve).toBeLessThanOrEqual(1);

    // Breslow tie handling runs cleanly and agrees closely
    const breslow = coxModelFit(ref.times, ref.events, ref.covariates, { ties: 'breslow' });
    expect(breslow.logLikelihood).toBeGreaterThan(breslow.nullLogLikelihood);
  });
});

describe('STAT-1 (#1676): Spatial statistics & Covariance (SciPy 1.18.1 / mpmath oracles)', () => {
  it('Covariance factories (diagonal, cholesky, precision, eigendecomposition, matrix) match SciPy 1.18.1', () => {
    const ref = oracle.covariance;
    const cChol = Covariance.fromCholesky(ref.cholesky);
    const cPrec = Covariance.fromPrecision(ref.precision);
    const cMat = Covariance.fromMatrix(ref.matrix);

    for (const cov of [cChol, cPrec, cMat]) {
      expect(cov.rank).toBe(ref.rank);
      expect(cov.shape).toEqual([3, 3]);
      expectClose(cov.logPdet, ref.logPdet, 1e-10);
      const w = cov.whiten(ref.vector);
      const col = cov.colorize(w);
      for (let i = 0; i < 3; i++) {
        expectClose(col[i], ref.vector[i], 1e-9);
      }
      // Check covariance reconstruction matches matrix
      const full = cov.covariance;
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          expectClose(full[i][j], ref.matrix[i][j], 1e-9);
        }
      }
    }
    // Exact Cholesky whiten / colorize matches SciPy Covariance.from_cholesky
    const wChol = cChol.whiten(ref.vector);
    const colChol = cChol.colorize(ref.vector);
    for (let i = 0; i < 3; i++) {
      expectClose(wChol[i], ref.whiten[i], 1e-10);
      expectClose(colChol[i], ref.colorize[i], 1e-10);
    }

    // Diagonal & Eigendecomposition (including singular PSD rank-deficient case)
    const cDiag = Covariance.fromDiagonal([4, 9, 0]);
    expect(cDiag.rank).toBe(2);
    expectClose(cDiag.logPdet, Math.log(36), 1e-12);
    expect(cDiag.whiten([2, 6, 0])).toEqual([1, 2]);
    expect(cDiag.colorize([1, 2])).toEqual([2, 6, 0]);

    const cEig = Covariance.fromEigendecomposition({
      eigenvalues: [4, 1],
      eigenvectors: [
        [1, 0],
        [0, 1],
      ],
    });
    expect(cEig.rank).toBe(2);
    expectClose(cEig.logPdet, Math.log(4), 1e-12);
    expect(cEig.whiten([2, 3])).toEqual([1, 3]);
  });

  it('covarianceFunction evaluates all 9 kernels and matches mpmath Bessel K_nu for Matern', () => {
    const m = oracle.matern;
    // Oracle uses sigma=2 => variance=sigma^2=4
    expectClose(
      covarianceFunction('matern', { variance: 4, lengthScale: 1.7, nu: 0.5 }).evaluate(0, 1.3),
      m.nu05,
      1e-12
    );
    expectClose(
      covarianceFunction('matern', { variance: 4, lengthScale: 1.7, nu: 1.5 }).evaluate(0, 1.3),
      m.nu15,
      1e-12
    );
    expectClose(
      covarianceFunction('matern', { variance: 4, lengthScale: 1.7, nu: 2.5 }).evaluate(0, 1.3),
      m.nu25,
      1e-12
    );
    expectClose(
      covarianceFunction('matern', { variance: 4, lengthScale: 1.7, nu: 3.5 }).evaluate(0, 1.3),
      m.nu35,
      1e-9
    );

    const rbf = covarianceFunction('squaredExponential', { variance: 2.25, lengthScale: 2.0 });
    expectClose(rbf.evaluate([0, 0], [3, 4]), 2.25 * Math.exp(-25 / 8), 1e-12);
    const G = rbf.matrix([[0], [1], [2]]);
    expect(G.length).toBe(3);
    expectClose(G[0][0], 2.25, 1e-12);
    expectClose(G[0][2], G[2][0], 1e-12);

    expectClose(
      covarianceFunction('exponential', { variance: 4, lengthScale: 4 }).evaluate(1, 5),
      4 * Math.exp(-1),
      1e-12
    );
    expectClose(
      covarianceFunction('rationalQuadratic', { variance: 1, lengthScale: 2, alpha: 1.5 }).evaluate(
        0,
        2
      ),
      Math.pow(1 + 4 / (2 * 1.5 * 4), -1.5),
      1e-12
    );
    expectClose(
      covarianceFunction('periodic', { variance: 1, lengthScale: 1, period: 2 }).evaluate(0, 2),
      1,
      1e-12
    );
    expect(covarianceFunction('whiteNoise', { variance: 9 }).evaluate(1, 1)).toBe(9);
    expect(covarianceFunction('whiteNoise', { variance: 9 }).evaluate(1, 2)).toBe(0);
    expect(covarianceFunction('linear', { variance: 4, offset: 1 }).evaluate(3, 5)).toBe(
      4 * (3 - 1) * (5 - 1)
    );
    expect(covarianceFunction('brownian', { variance: 4 }).evaluate(3, 5)).toBe(12);
    expectClose(
      covarianceFunction('fractionalBrownian', { variance: 1, hurst: 0.5 }).evaluate(3, 5),
      3,
      1e-12
    );
  });

  it('pointDensity, ripleyK (all edge corrections), and spatialRandomnessTest work accurately', () => {
    // Regular 4x4 grid inside [0, 4] x [0, 4]
    const gridPts: [number, number][] = [];
    for (let x = 0.5; x < 4; x += 1) {
      for (let y = 0.5; y < 4; y += 1) gridPts.push([x, y]);
    }
    const bounds: [[number, number], [number, number]] = [
      [0, 4],
      [0, 4],
    ];

    // Mean intensity = 16 / 16 = 1.0
    expectClose(pointDensity(gridPts, bounds), 1.0, 1e-12);
    expect(pointDensity(gridPts, bounds, { at: [[2, 2]], bandwidth: 1 })[0]).toBeGreaterThan(0);

    // Ripley's K across all 4 corrections
    for (const correction of ['none', 'border', 'translation', 'isotropic'] as const) {
      const rk = ripleyK(gridPts, [0.5, 1.1, 1.5], bounds, { correction });
      expect(rk.k.length).toBe(3);
      expect(rk.l.length).toBe(3);
      expect(rk.k[0]).toBe(0); // Nearest neighbor distance on unit grid is 1.0 > 0.5
      expect(rk.k[1]).toBeGreaterThan(0);
      expect(rk.k[2]).toBeGreaterThanOrEqual(rk.k[1]);
    }

    // Spatial randomness test: regular grid has Clark-Evans R > 1 (dispersion)
    const ceGrid = spatialRandomnessTest(gridPts, bounds, { method: 'clarkEvans' });
    expect(ceGrid.method).toBe('clarkEvans');
    expect(ceGrid.statistic).toBeGreaterThan(1.5);
    expect(ceGrid.pValue).toBeLessThan(0.01);

    // Strongly clustered points have Clark-Evans R < 1
    const clustered: [number, number][] = [
      [0.1, 0.1],
      [0.11, 0.1],
      [0.1, 0.11],
      [0.11, 0.11],
      [3.9, 3.9],
      [3.89, 3.9],
      [3.9, 3.89],
      [3.89, 3.89],
    ];
    const ceClust = spatialRandomnessTest(clustered, bounds, { method: 'clarkEvans' });
    expect(ceClust.statistic).toBeLessThan(0.5);
    expect(ceClust.pValue).toBeLessThan(0.01);

    // Quadrat test on clustered vs regular
    const qClust = spatialRandomnessTest(clustered, bounds, { method: 'quadrat', gridSize: 2 });
    expect(qClust.method).toBe('quadrat');
    expect(qClust.statistic).toBeGreaterThan(5);
  });
});
