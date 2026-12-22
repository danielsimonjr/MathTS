import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  alexandergovern,
  andersonKsamp,
  ansari,
  barnardExact,
  boschlooExact,
  brunnermunzel,
  bwsTest,
  chatterjeexi,
  combinePvalues,
  cramerVonMises,
  cramerVonMises2Samp,
  dunnett,
  eppsSingleton2Samp,
  fligner,
  goodnessOfFit,
  kurtosistest,
  monteCarloTest,
  moodScaleTest,
  multiscaleGraphcorr,
  normalCDF,
  pageTrendTest,
  pointbiserialr,
  poissonMeansTest,
  quantileTest,
  ranksums,
  skewtest,
  somersd,
  spearmanrho,
  statisticalPower,
  studentTTest,
  weightedtau,
} from '@danielsimonjr/mathts-statistics';
import { tTestPower } from '@danielsimonjr/mathts-functions';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REF = JSON.parse(readFileSync(join(__dirname, 'parity-1686-ref.json'), 'utf8'));
const SC = REF.scipy_tests;

function expectRelClose(actual: number, expected: number, relTol = 1e-11, absTol = 1e-12): void {
  expect(Number.isFinite(actual)).toBe(true);
  const diff = Math.abs(actual - expected);
  const scale = Math.max(Math.abs(expected), 1);
  expect(diff).toBeLessThanOrEqual(Math.max(absTol, relTol * scale));
}

describe('SciPy Nonparametric Location & Scale Tests (Rows 26, 28, 35, 36, 46, 58, 61, 69)', () => {
  it('matches SciPy alexandergovern', () => {
    const [g1, g2, g3] = SC.alexandergovern.groups;
    const r = alexandergovern(g1, g2, g3);
    expectRelClose(r.statistic, SC.alexandergovern.statistic, 1e-12);
    expectRelClose(r.pValue, SC.alexandergovern.pValue, 1e-12);
    expect(() => alexandergovern([1, 2])).toThrow(RangeError);
  });

  it('matches SciPy ansari (exact no-ties & asymptotic with ties)', () => {
    const { x, y, x_ties, y_ties, cases } = SC.ansari;
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const rEx = ansari(x, y, { alternative: alt });
      expectRelClose(rEx.statistic, cases[`exact_${alt}`].statistic, 1e-12);
      expectRelClose(rEx.pValue, cases[`exact_${alt}`].pValue, 1e-12);

      const rTi = ansari(x_ties, y_ties, { alternative: alt });
      expectRelClose(rTi.statistic, cases[`ties_${alt}`].statistic, 1e-12);
      expectRelClose(rTi.pValue, cases[`ties_${alt}`].pValue, 1e-12);
    }
    expect(() => ansari([], [1, 2])).toThrow(RangeError);
    expect(() => Reflect.apply(ansari, undefined, [x, y, { bad: 1 }])).toThrow(TypeError);
  });

  it('matches SciPy brunnermunzel across t and normal distributions and alternatives', () => {
    const { x, y, cases } = SC.brunnermunzel;
    for (const dist of ['t', 'normal'] as const) {
      for (const alt of ['two-sided', 'less', 'greater'] as const) {
        const r = brunnermunzel(x, y, { distribution: dist, alternative: alt });
        expectRelClose(r.statistic, cases[`${dist}_${alt}`].statistic, 1e-12);
        expectRelClose(r.pValue, cases[`${dist}_${alt}`].pValue, 1e-11);
      }
    }
    expect(() => brunnermunzel([1], [2, 3])).toThrow(RangeError);
    expect(() => Reflect.apply(brunnermunzel, undefined, [x, y, { distribution: 'chi2' }])).toThrow(
      TypeError
    );
  });

  it('matches SciPy bws_test statistic and permutation p-value', () => {
    const { x, y, cases } = SC.bws_test;
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const r = bwsTest(x, y, { alternative: alt, resamples: 2000, seed: 7 });
      expectRelClose(r.statistic, cases[alt].statistic, 1e-12);
      expect(Math.abs(r.pValue - cases[alt].pValue)).toBeLessThan(0.03);
    }
    expect(() => bwsTest([], [2, 3])).toThrow(RangeError);
  });

  it('matches SciPy fligner for median, mean, and trimmed centers', () => {
    const { groups, centers } = SC.fligner;
    for (const center of ['median', 'mean', 'trimmed'] as const) {
      const r = fligner(groups, { center });
      expectRelClose(r.statistic, centers[center].statistic, 1e-12);
      expectRelClose(r.pValue, centers[center].pValue, 1e-12);
    }
    expect(() => Reflect.apply(fligner, undefined, [groups, { center: 'mode' }])).toThrow(
      TypeError
    );
  });

  it('matches SciPy mood (moodScaleTest) across alternatives', () => {
    const { x, y, cases } = SC.mood;
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const r = moodScaleTest(x, y, { alternative: alt });
      expectRelClose(r.statistic, cases[alt].statistic, 1e-12);
      expectRelClose(r.pValue, cases[alt].pValue, 1e-12);
    }
    expect(Number.isNaN(moodScaleTest([1], [2]).statistic)).toBe(true);
    expect(Number.isNaN(moodScaleTest([], [1, 2]).statistic)).toBe(true);
  });

  it('matches SciPy page_trend_test (exact and asymptotic)', () => {
    const { data, exact, asymptotic } = SC.page_trend_test;
    const rEx = pageTrendTest(data, { method: 'exact' });
    expectRelClose(rEx.statistic, exact.statistic, 1e-12);
    expectRelClose(rEx.pValue, exact.pValue, 1e-12);
    const rAs = pageTrendTest(data, { method: 'asymptotic' });
    expectRelClose(rAs.statistic, asymptotic.statistic, 1e-12);
    expectRelClose(rAs.pValue, asymptotic.pValue, 1e-12);
    // Custom predicted ranks
    const rRev = pageTrendTest(data, { predictedRanks: [4, 3, 2, 1], method: 'asymptotic' });
    expect(rRev.pValue).toBeGreaterThan(0.9);
  });

  it('matches SciPy ranksums across alternatives', () => {
    const { x, y, cases } = SC.ranksums;
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const r = ranksums(x, y, { alternative: alt });
      expectRelClose(r.statistic, cases[alt].statistic, 1e-12);
      expectRelClose(r.pValue, cases[alt].pValue, 1e-12);
    }
  });
});

describe('SciPy Exact 2x2, Count, Quantile & Shape Tests (Rows 31, 33, 51, 66, 68, 73)', () => {
  it('matches SciPy barnard_exact across pooled and alternatives', () => {
    const { table, cases } = SC.barnard_exact;
    for (const pooled of [true, false]) {
      for (const alt of ['two-sided', 'less', 'greater'] as const) {
        const ref = cases[`pooled_${pooled ? 'True' : 'False'}_${alt}`];
        const r = barnardExact(table, { pooled, alternative: alt, n: 32 });
        expectRelClose(r.statistic, ref.statistic, 1e-12);
        expectRelClose(r.pValue, ref.pValue, 1e-9);
      }
    }
    expect(() =>
      barnardExact([
        [1, 2, 3],
        [4, 5, 6],
      ])
    ).toThrow(RangeError);
  });

  it('matches SciPy boschloo_exact across alternatives', () => {
    const { table, cases } = SC.boschloo_exact;
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const r = boschlooExact(table, { alternative: alt, n: 32 });
      expectRelClose(r.statistic, cases[alt].statistic, 1e-12);
      expectRelClose(r.pValue, cases[alt].pValue, 1e-9);
    }
  });

  it('matches SciPy poisson_means_test across diff and alternatives', () => {
    for (const diff of [0.0, 0.5]) {
      for (const alt of ['two-sided', 'less', 'greater'] as const) {
        const ref = SC.poisson_means_test.cases[`d${diff.toFixed(1)}_${alt}`];
        const r = poissonMeansTest(12, 10.0, 5, 8.0, { diff, alternative: alt });
        expectRelClose(r.statistic, ref.statistic, 1e-12);
        expectRelClose(r.pValue, ref.pValue, 1e-10);
      }
    }
    expect(() => poissonMeansTest(-1, 10, 5, 8)).toThrow(RangeError);
    expect(() => poissonMeansTest(12, 0, 5, 8)).toThrow(RangeError);
  });

  it('matches SciPy quantile_test and confidenceInterval', () => {
    const { x, cases } = SC.quantile_test;
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const ref = cases[`p05_${alt}`];
      const r = quantileTest(x, { q: 4.0, p: 0.5, alternative: alt });
      expectRelClose(r.statistic, ref.statistic, 1e-12);
      expectRelClose(r.pValue, ref.pValue, 1e-12);
      const ci = r.confidenceInterval(0.95);
      if (ref.ci[0] === '-inf') {
        expect(ci.low).toBe(-Infinity);
      } else {
        expectRelClose(ci.low, ref.ci[0], 1e-12);
      }
      if (ref.ci[1] === 'inf') {
        expect(ci.high).toBe(Infinity);
      } else {
        expectRelClose(ci.high, ref.ci[1], 1e-12);
      }
    }
    expect(() => quantileTest([], { q: 1 })).toThrow(RangeError);
    expect(() => quantileTest(x, { p: 1.5 })).toThrow(RangeError);
  });

  it('matches SciPy skewtest and kurtosistest across alternatives', () => {
    const { x, skew, kurtosis } = SC.shape_tests;
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const rs = skewtest(x, { alternative: alt });
      expectRelClose(rs.statistic, skew[alt].statistic, 1e-12);
      expectRelClose(rs.pValue, skew[alt].pValue, 1e-12);

      const rk = kurtosistest(x, { alternative: alt });
      expectRelClose(rk.statistic, kurtosis[alt].statistic, 1e-12);
      expectRelClose(rk.pValue, kurtosis[alt].pValue, 1e-12);
    }
    expect(() => skewtest([1, 2, 3])).toThrow(RangeError);
    expect(() => kurtosistest([1, 2, 3, 4])).toThrow(RangeError);
  });
});

describe('SciPy EDF, GoF, Meta, Dunnett, Resampling & Power (Rows 27, 38, 40, 41, 43, 44, 48, 57, 67)', () => {
  it('matches SciPy anderson_ksamp (midrank and right)', () => {
    const { groups, midrank, right } = SC.anderson_ksamp;
    const rM = andersonKsamp(groups, { midrank: true });
    expectRelClose(rM.statistic, midrank.statistic, 1e-11);
    expectRelClose(rM.pValue, midrank.pValue, 1e-4);
    const rR = andersonKsamp(groups, { midrank: false });
    expectRelClose(rR.statistic, right.statistic, 1e-11);
    expectRelClose(rR.pValue, right.pValue, 1e-4);
  });

  it('matches SciPy cramervonmises and cramervonmises_2samp', () => {
    const c1n = cramerVonMises(SC.cramervonmises.x_norm, 'norm');
    expectRelClose(c1n.statistic, SC.cramervonmises.norm.statistic, 1e-12);
    expectRelClose(c1n.pValue, SC.cramervonmises.norm.pValue, 1e-6);

    const c1u = cramerVonMises(SC.cramervonmises.x_unif, 'uniform');
    expectRelClose(c1u.statistic, SC.cramervonmises.uniform.statistic, 1e-12);
    expectRelClose(c1u.pValue, SC.cramervonmises.uniform.pValue, 1e-6);

    // Custom CDF function works identically
    const c1Fn = cramerVonMises(SC.cramervonmises.x_norm, (v) => normalCDF(v, 0, 1));
    expectRelClose(c1Fn.statistic, c1n.statistic, 1e-12);

    const { x, y, exact, asymptotic } = SC.cramervonmises_2samp;
    const c2e = cramerVonMises2Samp(x, y, { method: 'exact' });
    expectRelClose(c2e.statistic, exact.statistic, 1e-12);
    expectRelClose(c2e.pValue, exact.pValue, 1e-12);
    const c2a = cramerVonMises2Samp(x, y, { method: 'asymptotic' });
    expectRelClose(c2a.statistic, asymptotic.statistic, 1e-12);
    expectRelClose(c2a.pValue, asymptotic.pValue, 1e-6);
  });

  it('matches SciPy epps_singleton_2samp', () => {
    const { x, y, statistic, pValue } = SC.epps_singleton_2samp;
    const r = eppsSingleton2Samp(x, y);
    expectRelClose(r.statistic, statistic, 1e-10);
    expectRelClose(r.pValue, pValue, 1e-10);
    expect(() => eppsSingleton2Samp([1, 2, 3], [4, 5, 6])).toThrow(RangeError);
  });

  it('matches SciPy combine_pvalues across all 5 methods + weighted Stouffer', () => {
    const { pvalues, weights, methods } = SC.combine_pvalues;
    for (const m of ['fisher', 'pearson', 'tippett', 'stouffer', 'mudholkar_george'] as const) {
      const r = combinePvalues(pvalues, { method: m });
      expectRelClose(r.statistic, methods[m].statistic, 1e-12);
      expectRelClose(r.pValue, methods[m].pValue, 1e-12);
    }
    const rSw = combinePvalues(pvalues, { method: 'stouffer', weights });
    expectRelClose(rSw.statistic, methods.stouffer_weighted.statistic, 1e-12);
    expectRelClose(rSw.pValue, methods.stouffer_weighted.pValue, 1e-12);
    expect(() => combinePvalues([0.5, 1.2])).toThrow(RangeError);
  });

  it('matches exact Dunnett statistics, p-values, and simultaneous confidence intervals', () => {
    const { control, samples, cases } = SC.dunnett;
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const ref = cases[alt];
      const r = dunnett(samples, control, { alternative: alt });
      expect(r.statistic.length).toBe(3);
      for (let i = 0; i < 3; i++) {
        expectRelClose(r.statistic[i], ref.statistic[i], 1e-12);
        expectRelClose(r.pValue[i], ref.pValue[i], 1e-8);
      }
      const ci = r.confidenceInterval(0.95);
      for (let i = 0; i < 3; i++) {
        if (ref.ci_low[i] === '-inf') {
          expect(ci.low[i]).toBe(-Infinity);
        } else {
          expectRelClose(ci.low[i], ref.ci_low[i], 1e-3);
        }
        if (ref.ci_high[i] === 'inf') {
          expect(ci.high[i]).toBe(Infinity);
        } else {
          expectRelClose(ci.high[i], ref.ci_high[i], 1e-3);
        }
      }
    }
    expect(() => dunnett([], control)).toThrow(RangeError);
  });

  it('runs monteCarloTest, goodnessOfFit, and statisticalPower deterministically with valid calibration', () => {
    const data = [1.1, 1.4, 1.8, 2.0, 2.2, 2.5, 2.7, 3.0, 3.1, 3.5];
    const mc1 = monteCarloTest(
      data,
      (n, rng) => Array.from({ length: n }, () => rng()),
      (arr) => arr.reduce((a, b) => a + b, 0) / arr.length,
      { resamples: 300, seed: 99, alternative: 'greater' }
    );
    const mc2 = monteCarloTest(
      data,
      (n, rng) => Array.from({ length: n }, () => rng()),
      (arr) => arr.reduce((a, b) => a + b, 0) / arr.length,
      { resamples: 300, seed: 99, alternative: 'greater' }
    );
    expect(mc1.statistic).toBe(mc2.statistic);
    expect(mc1.pValue).toBe(mc2.pValue);
    expect(mc1.pValue).toBeLessThan(0.02);

    const gofNorm = goodnessOfFit('norm', data, { statistic: 'ad', resamples: 199, seed: 42 });
    expect(gofNorm.statistic).toBeGreaterThan(0);
    expect(gofNorm.pValue).toBeGreaterThan(0.05);
    const gofKs = goodnessOfFit('expon', data, { statistic: 'ks', resamples: 99, seed: 42 });
    const gofCvm = goodnessOfFit('logistic', data, { statistic: 'cvm', resamples: 99, seed: 42 });
    const gofFill = goodnessOfFit('laplace', data, {
      statistic: 'filliben',
      resamples: 99,
      seed: 42,
    });
    expect(gofKs.pValue).toBeGreaterThanOrEqual(0);
    expect(gofCvm.pValue).toBeGreaterThanOrEqual(0);
    expect(gofFill.pValue).toBeGreaterThanOrEqual(0);

    // statisticalPower matches analytical tTestPower on 2-sample Student t-test
    const analytical = tTestPower(0.8, 25, 0.05);
    const drawNorm = (mu: number) => (n: number, rng: () => number) => {
      const out: number[] = [];
      for (let i = 0; i < n; i++) {
        const u1 = Math.max(1e-15, rng());
        const u2 = rng();
        out.push(mu + Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2));
      }
      return out;
    };
    const sim = statisticalPower(
      (x, y) => studentTTest(x, y, { equalVar: true }).pValue,
      [drawNorm(0), drawNorm(0.8)],
      [25, 25],
      { resamples: 600, significance: 0.05, seed: 2026 }
    );
    expect(Math.abs(sim.power - analytical)).toBeLessThan(0.07);
    expect(sim.pValues.length).toBe(600);
  });
});

describe('SciPy Correlation & Association Tests (Rows 37, 59, 65, 74, 76, 81)', () => {
  it('matches SciPy chatterjeexi (continuous & ties)', () => {
    const { x, y_lin, y_quad, continuous, ties } = SC.chatterjeexi;
    const r1 = chatterjeexi(x, y_lin, { yContinuous: true });
    expectRelClose(r1.statistic, continuous.statistic, 1e-12);
    expectRelClose(r1.pValue, continuous.pValue, 1e-12);

    const r2 = chatterjeexi(x, y_quad, { yContinuous: false });
    expectRelClose(r2.statistic, ties.statistic, 1e-12);
    expectRelClose(r2.pValue, ties.pValue, 1e-12);
  });

  it('matches SciPy multiscale_graphcorr statistic and optimal scale', () => {
    const { x, y, statistic, optimalScale } = SC.multiscale_graphcorr;
    const r0 = multiscaleGraphcorr(x, y, { reps: 0 });
    expectRelClose(r0.statistic, statistic, 1e-12);
    expect(r0.optimalScale).toEqual(optimalScale);
    expect(Number.isNaN(r0.pValue)).toBe(true);

    const r = multiscaleGraphcorr(x, y, { reps: 100, seed: 42 });
    expectRelClose(r.statistic, statistic, 1e-12);
    expect(r.pValue).toBeLessThan(0.05);
  });

  it('matches SciPy pointbiserialr', () => {
    const { x, y, statistic, pValue } = SC.pointbiserialr;
    const r = pointbiserialr(x, y);
    expectRelClose(r.statistic, statistic, 1e-12);
    expectRelClose(r.pValue, pValue, 1e-12);
    expect(() => pointbiserialr([0, 1], [1, 2, 3])).toThrow(RangeError);
  });

  it('matches SciPy somersd on 1D arrays and 2D contingency tables', () => {
    const { x, y, table, cases } = SC.somersd;
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const r1 = somersd(x, y, { alternative: alt });
      expectRelClose(r1.statistic, cases[`vec_${alt}`].statistic, 1e-12);
      expectRelClose(r1.pValue, cases[`vec_${alt}`].pValue, 1e-12);

      const r2 = somersd(table, { alternative: alt });
      expectRelClose(r2.statistic, cases[`tbl_${alt}`].statistic, 1e-12);
      expectRelClose(r2.pValue, cases[`tbl_${alt}`].pValue, 1e-12);
    }
  });

  it('matches SciPy spearmanrho across alternatives (asymptotic & permutation)', () => {
    const { x, y, cases } = SC.spearmanrho;
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const r = spearmanrho(x, y, { alternative: alt });
      expectRelClose(r.statistic, cases[alt].statistic, 1e-12);
      expectRelClose(r.pValue, cases[alt].pValue, 1e-12);
    }
    const rPerm = spearmanrho(x, y, { method: 'permutation', resamples: 500, seed: 11 });
    expectRelClose(rPerm.statistic, cases['two-sided'].statistic, 1e-12);
    expect(rPerm.pValue).toBeLessThan(0.05);
  });

  it('matches SciPy weightedtau across additive and rank combinations', () => {
    const { x, y, cases } = SC.weightedtau;
    for (const additive of [true, false]) {
      for (const rank of [true, false]) {
        const ref = cases[`add_${additive ? 'True' : 'False'}_rank_${rank ? 'True' : 'False'}`];
        const r = weightedtau(x, y, { additive, rank });
        expectRelClose(r.statistic, ref.statistic, 1e-12);
      }
    }
  });
});
