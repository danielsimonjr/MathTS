import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  baringhausHenzeTest,
  blomqvistBetaTest,
  brownForsytheTest,
  conoverTest,
  goodmanKruskalGammaTest,
  hoeffdingDTest,
  kuiperTest,
  leveneTest,
  logRankTest,
  mardiaCombinedTest,
  mardiaKurtosisTest,
  mardiaSkewnessTest,
  pairedZTest,
  pearsonCorrelationTest,
  pearsonr,
  pillaiTraceTest,
  siegelTukeyTest,
  spearmanRankTest,
  spearmanr,
  varianceEquivalenceTest,
  verifyTestAssumptions,
  watsonUSquareTest,
  wilksWTest,
} from '@danielsimonjr/mathts-statistics';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REF = JSON.parse(readFileSync(join(__dirname, 'parity-1686-ref.json'), 'utf8'));
const MM = REF.mathematica_tests;
const ML = REF.matlab_models;

function expectRelClose(actual: number, expected: number, relTol = 1e-11, absTol = 1e-12): void {
  expect(Number.isFinite(actual)).toBe(true);
  const diff = Math.abs(actual - expected);
  const scale = Math.max(Math.abs(expected), 1);
  expect(diff).toBeLessThanOrEqual(Math.max(absTol, relTol * scale));
}

describe('Mathematica Variance, Location & Survival Tests (Rows 34, 39, 52, 62, 71, 78, 79)', () => {
  it('matches SciPy levene for brownForsytheTest and leveneTest centers', () => {
    const { groups, median, mean, trimmed } = MM.brown_forsythe;
    const bf = brownForsytheTest(groups);
    expectRelClose(bf.statistic, median.statistic, 1e-12);
    expectRelClose(bf.pValue, median.pValue, 1e-12);

    const lm = leveneTest(groups, 'mean');
    expectRelClose(lm.statistic, mean.statistic, 1e-12);
    expectRelClose(lm.pValue, mean.pValue, 1e-12);

    const lt = leveneTest(groups, 'trimmed');
    expectRelClose(lt.statistic, trimmed.statistic, 1e-12);
    expectRelClose(lt.pValue, trimmed.pValue, 1e-12);

    expect(() => Reflect.apply(leveneTest, undefined, [groups, 'bogus'])).toThrow(TypeError);
  });

  it('matches exact pairedZTest across alternatives', () => {
    const { x, y, sigma, statistic, pTwo, pGreater, pLess } = MM.paired_z;
    const rTwo = pairedZTest(x, y, sigma, { alternative: 'two-sided' });
    expectRelClose(rTwo.statistic, statistic, 1e-12);
    expectRelClose(rTwo.pValue, pTwo, 1e-12);

    const rG = pairedZTest(x, y, sigma, { alternative: 'greater' });
    expectRelClose(rG.pValue, pGreater, 1e-12);

    const rL = pairedZTest(x, y, sigma, { alternative: 'less' });
    expectRelClose(rL.pValue, pLess, 1e-12);

    // Non-zero null mean difference
    const rShift = pairedZTest(x, y, sigma, { mu0: 0.7 });
    expect(rShift.pValue).toBeGreaterThan(rTwo.pValue);
    expect(() => pairedZTest(x, y, -1)).toThrow(RangeError);
    expect(() => pairedZTest([1, 2], [1], sigma)).toThrow(RangeError);
  });

  it('matches exact Conover squared-ranks test and Siegel-Tukey scale test', () => {
    const { groups, statistic, pValue } = MM.conover;
    const rc = conoverTest(groups);
    expectRelClose(rc.statistic, statistic, 1e-12);
    expectRelClose(rc.pValue, pValue, 1e-12);
    expect(rc.degreesOfFreedom).toBe(2);

    const x = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0];
    const y = [-10.0, -5.0, 0.0, 4.5, 9.0, 15.0, 22.0, 30.0];
    const st = siegelTukeyTest(x, y);
    expect(st.pValue).toBeLessThan(0.1);
    const stLess = siegelTukeyTest(x, y, { alternative: 'less', adjustMedian: true });
    expect(stLess.pValue).toBeGreaterThanOrEqual(0);
    expect(stLess.pValue).toBeLessThanOrEqual(1);
    expect(() => siegelTukeyTest([], y)).toThrow(RangeError);
  });

  it('matches exact Mantel-Haenszel logRankTest with censoring and all 4 weight schemes', () => {
    const { t1, e1, t2, e2, statistic, pValue, observed, expected } = MM.log_rank;
    const r = logRankTest([
      { times: t1, events: e1 },
      { times: t2, events: e2 },
    ]);
    expectRelClose(r.statistic, statistic, 1e-11);
    expectRelClose(r.pValue, pValue, 1e-11);
    expect(r.degreesOfFreedom).toBe(1);
    expectRelClose(r.observed[0], observed[0], 1e-12);
    expectRelClose(r.expected[0], expected[0], 1e-12);

    for (const weights of ['wilcoxon', 'tarone-ware', 'peto'] as const) {
      const rw = logRankTest(
        [
          { times: t1, events: e1 },
          { times: t2, events: e2 },
        ],
        { weights }
      );
      expect(rw.statistic).toBeGreaterThan(0);
      expect(rw.pValue).toBeGreaterThanOrEqual(0);
      expect(rw.pValue).toBeLessThanOrEqual(1);
    }

    // 3-group survival test
    const r3 = logRankTest([
      { times: t1, events: e1 },
      { times: t2, events: e2 },
      { times: [2, 5, 9, 12, 15, 20], events: [1, 1, 0, 1, 1, 1] },
    ]);
    expect(r3.degreesOfFreedom).toBe(2);
    expect(r3.pValue).toBeGreaterThanOrEqual(0);
    expect(() => logRankTest([{ times: t1 }])).toThrow(RangeError);
  });

  it('dispatches varianceEquivalenceTest across all methods and verifyTestAssumptions across test types', () => {
    const { groups } = MM.brown_forsythe;
    for (const method of [
      'auto',
      'levene',
      'brown-forsythe',
      'bartlett',
      'fligner',
      'conover',
    ] as const) {
      const r = varianceEquivalenceTest(groups, { method });
      expect(r.statistic).toBeGreaterThanOrEqual(0);
      expect(r.pValue).toBeGreaterThanOrEqual(0);
      expect(r.pValue).toBeLessThanOrEqual(1);
    }
    const rF = varianceEquivalenceTest([groups[0], groups[1]], { method: 'f-test' });
    expect(rF.method).toBe('f-test');
    expect(() => varianceEquivalenceTest(groups, { method: 'f-test' })).toThrow(RangeError);

    const vT = verifyTestAssumptions(
      [
        [1.1, 1.8, 2.0, 2.3, 2.5, 2.7, 3.0, 3.3, 3.8, 4.1],
        [2.1, 2.7, 3.0, 3.2, 3.6, 3.9, 4.2, 4.5, 4.8, 5.2],
      ],
      't-test'
    );
    expect(vT.checks.length).toBeGreaterThanOrEqual(3);
    expect(typeof vT.passed).toBe('boolean');

    const vAnova = verifyTestAssumptions(groups, 'anova');
    expect(vAnova.checks.some((c) => c.assumption === 'equal variance')).toBe(true);

    const vPearson = verifyTestAssumptions(
      [
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        [2, 4, 5, 8, 10, 11, 14, 16, 17, 20],
      ],
      'pearson'
    );
    expect(vPearson.checks.length).toBeGreaterThanOrEqual(2);

    const vWilcox = verifyTestAssumptions([1, 2, 3, 4, 5, 6, 7, 8], 'wilcoxon');
    expect(vWilcox.checks.length).toBeGreaterThanOrEqual(1);
  });
});

describe('Mathematica EDF, Association & Multivariate Tests (Rows 30, 32, 47, 49, 50, 53-55, 63, 64, 75, 80, 82)', () => {
  it('matches exact KuiperTest and WatsonUSquareTest statistics and p-values', () => {
    const kp = kuiperTest(MM.kuiper.x, 'norm');
    expectRelClose(kp.statistic, MM.kuiper.statistic, 1e-12);
    expectRelClose(kp.pValue, MM.kuiper.pValue, 1e-11);

    const wu = watsonUSquareTest(MM.watson_u2.x, 'norm');
    expectRelClose(wu.statistic, MM.watson_u2.statistic, 1e-12);
    expectRelClose(wu.pValue, MM.watson_u2.pValue, 1e-11);
  });

  it('matches exact Blomqvist beta, Goodman-Kruskal gamma, Hoeffding D, Pearson & Spearman tests', () => {
    const bl = blomqvistBetaTest(MM.blomqvist_beta.x, MM.blomqvist_beta.y);
    expectRelClose(bl.statistic, MM.blomqvist_beta.statistic, 1e-12);
    expect(bl.pValue).toBeGreaterThanOrEqual(0);
    expect(bl.pValue).toBeLessThanOrEqual(1);

    const gk = goodmanKruskalGammaTest(MM.goodman_kruskal_gamma.x, MM.goodman_kruskal_gamma.y);
    expectRelClose(gk.statistic, MM.goodman_kruskal_gamma.gamma, 1e-12);
    expect(gk.zStatistic).toBeGreaterThan(0);
    expect(gk.pValue).toBeLessThan(1e-4);

    const hd = hoeffdingDTest(MM.hoeffding_d.x, MM.hoeffding_d.y);
    expectRelClose(hd.statistic, MM.hoeffding_d.statistic, 1e-12);
    expect(hd.pValue).toBeLessThan(0.05);

    const px = [1, 2, 3, 4, 5, 6, 7, 8];
    const py = [2, 1, 4, 3, 6, 5, 8, 7];
    const pr = pearsonCorrelationTest(px, py);
    const prBase = pearsonr(px, py);
    expectRelClose(pr.statistic, prBase.coefficient, 1e-12);
    expectRelClose(pr.pValue, prBase.pValue, 1e-12);
    expect(pr.confidenceInterval[0]).toBeLessThan(pr.statistic);
    expect(pr.confidenceInterval[1]).toBeGreaterThan(pr.statistic);
    // Non-zero rho0 uses Fisher z test
    const prH0 = pearsonCorrelationTest(px, py, { rho0: 0.9, alternative: 'two-sided' });
    expect(prH0.pValue).toBeGreaterThan(0.1);

    const sr = spearmanRankTest(px, py);
    const srBase = spearmanr(px, py);
    expectRelClose(sr.statistic, srBase.coefficient, 1e-12);
    expectRelClose(sr.pValue, srBase.pValue, 1e-12);
  });

  it('matches exact Mardia skewness/kurtosis/combined, Baringhaus-Henze, Pillai trace & Wilks W', () => {
    const m = MM.mardia;
    const ms = mardiaSkewnessTest(m.X);
    expectRelClose(ms.skewness, m.b1p, 1e-11);
    expectRelClose(ms.statistic, m.skewChi2, 1e-11);
    expect(ms.degreesOfFreedom).toBe(m.skewDf);
    expectRelClose(ms.pValue, m.skewP, 1e-11);

    const msSmall = mardiaSkewnessTest(m.X, { smallSampleCorrection: true });
    expect(msSmall.statistic).toBeGreaterThan(ms.statistic);

    const mk = mardiaKurtosisTest(m.X);
    expectRelClose(mk.kurtosis, m.b2p, 1e-11);
    expectRelClose(mk.statistic, m.kurtZ, 1e-11);
    expectRelClose(mk.pValue, m.kurtP, 1e-11);

    const mc = mardiaCombinedTest(m.X);
    expectRelClose(mc.skewness.skewness, m.b1p, 1e-11);
    expectRelClose(mc.kurtosis.kurtosis, m.b2p, 1e-11);
    expectRelClose(mc.statistic, m.skewChi2 + m.kurtZ * m.kurtZ, 1e-11);
    expect(mc.degreesOfFreedom).toBe(m.skewDf + 1);
    expect(mc.pValue).toBeGreaterThan(0.1);

    // Exact BHEP statistic at beta = 1 / sqrt(2) AND default Henze-Zirkler optimal beta
    const bh = baringhausHenzeTest(MM.baringhaus_henze.X, { beta: MM.baringhaus_henze.beta });
    expectRelClose(bh.statistic, MM.baringhaus_henze.statistic, 1e-10);
    expect(bh.pValue).toBeGreaterThan(0.05);
    const bhDefault = baringhausHenzeTest(MM.baringhaus_henze.X);
    expect(bhDefault.pValue).toBeGreaterThan(0.05);

    const groupMats: number[][][] = [
      ML.manova1.Y.slice(0, 5),
      ML.manova1.Y.slice(5, 10),
      ML.manova1.Y.slice(10, 15),
    ];
    const pt = pillaiTraceTest(groupMats);
    expectRelClose(pt.statistic, ML.manova1.pillai, 1e-10);
    expect(pt.pValue).toBeLessThan(1e-4);

    const ww = wilksWTest(groupMats);
    expectRelClose(ww.statistic, ML.manova1.wilks, 1e-10);
    expect(ww.pValue).toBeLessThan(1e-4);
  });
});
