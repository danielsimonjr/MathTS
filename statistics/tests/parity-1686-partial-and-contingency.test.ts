import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { matrix } from '@danielsimonjr/mathts-matrix';
import * as functions from '@danielsimonjr/mathts-functions';
import * as statistics from '@danielsimonjr/mathts-statistics';
import {
  andersonDarlingTest,
  anova,
  binomialTest,
  bootstrapCI,
  contingencyAssociation,
  contingencyMargins,
  crosstab,
  expectedFreq,
  fisherExact,
  leveneTest,
  mannWhitneyTest,
  oddsRatio,
  permutationTest,
  proportionCI,
  relativeRisk,
  signedRankTest,
  studentTTest,
  ttestIndFromStats,
  wilcoxon,
} from '@danielsimonjr/mathts-statistics';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REF = JSON.parse(readFileSync(join(__dirname, 'parity-1686-ref.json'), 'utf8'));
const PC = REF.partial_and_contingency;

function expectRelClose(actual: number, expected: number, relTol = 1e-12, absTol = 1e-13): void {
  expect(Number.isFinite(actual)).toBe(true);
  const diff = Math.abs(actual - expected);
  const scale = Math.max(Math.abs(expected), 1);
  expect(diff).toBeLessThanOrEqual(Math.max(absTol, relTol * scale));
}

describe('#1686 STAT-5 export ownership (statistics === functions)', () => {
  const newRuntimeSymbols = [
    'ttestIndFromStats',
    'skewtest',
    'kurtosistest',
    'pairedZTest',
    'brownForsytheTest',
    'signedRankTest',
    'contingencyMargins',
    'expectedFreq',
    'crosstab',
    'contingencyAssociation',
    'oddsRatio',
    'relativeRisk',
    'barnardExact',
    'boschlooExact',
    'poissonMeansTest',
    'quantileTest',
    'alexandergovern',
    'ansari',
    'brunnermunzel',
    'bwsTest',
    'conoverTest',
    'fligner',
    'moodScaleTest',
    'pageTrendTest',
    'ranksums',
    'siegelTukeyTest',
    'andersonKsamp',
    'cramerVonMises',
    'cramerVonMises2Samp',
    'eppsSingleton2Samp',
    'kuiperTest',
    'watsonUSquareTest',
    'combinePvalues',
    'dunnett',
    'monteCarloTest',
    'goodnessOfFit',
    'statisticalPower',
    'logRankTest',
    'varianceEquivalenceTest',
    'verifyTestAssumptions',
    'blomqvistBetaTest',
    'chatterjeexi',
    'somersd',
    'goodmanKruskalGammaTest',
    'hoeffdingDTest',
    'multiscaleGraphcorr',
    'pearsonCorrelationTest',
    'pointbiserialr',
    'spearmanrho',
    'spearmanRankTest',
    'weightedtau',
    'dummyvar',
    'groupmeans',
    'anovan',
    'coeftest',
    'margmean',
    'varianceComponent',
    'manova1',
    'manova',
    'pillaiTraceTest',
    'wilksWTest',
    'canoncorr',
    'canonvars',
    'mardiaSkewnessTest',
    'mardiaKurtosisTest',
    'mardiaCombinedTest',
    'baringhausHenzeTest',
    'RepeatedMeasuresModel',
    'fitrm',
    'mauchly',
    'sphericityEpsilon',
    'ranova',
  ] as const;

  it('exports all 72 new STAT-5 symbols identically from both statistics and functions', () => {
    for (const sym of newRuntimeSymbols) {
      const sVal = Reflect.get(statistics, sym);
      const fVal = Reflect.get(functions, sym);
      expect(sVal, `statistics.${sym}`).toBeDefined();
      expect(fVal, `functions.${sym}`).toBe(sVal);
    }
  });
});

describe('Row 1: mannWhitneyTest (alternative, method, option validation)', () => {
  const { a1, b1, a_ties, b_ties, cases } = PC.mannwhitneyu;

  it('matches SciPy 1.18.1 across all alternatives and exact/asymptotic/auto methods', async () => {
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      for (const method of ['auto', 'exact', 'asymptotic'] as const) {
        const ref = cases[`small_${alt}_${method}`];
        const res = await mannWhitneyTest(a1, b1, { alternative: alt, method });
        expectRelClose(res.pValue, ref.pValue, 1e-12);
        if (alt !== 'two-sided') {
          expectRelClose(res.uStatistic, ref.statistic, 1e-12);
        }
      }
      const refTies = cases[`ties_${alt}_asymptotic`];
      const resTies = await mannWhitneyTest(a_ties, b_ties, {
        alternative: alt,
        method: 'asymptotic',
      });
      expectRelClose(resTies.pValue, refTies.pValue, 1e-12);
    }
  });

  it('fixes the silent-ignore defect: alternative=less differs from two-sided', async () => {
    const twoSided = await mannWhitneyTest(a1, b1);
    const less = await mannWhitneyTest(a1, b1, { alternative: 'less' });
    const greater = await mannWhitneyTest(a1, b1, { alternative: 'greater' });
    expect(less.pValue).not.toBeCloseTo(twoSided.pValue, 4);
    expectRelClose(
      less.pValue + greater.pValue,
      1 + (cases.small_less_exact.pValue + cases.small_greater_exact.pValue - 1),
      1e-12
    );
  });

  it('rejects unknown option keys and invalid option values with TypeError', async () => {
    await expect(
      Promise.resolve().then(() =>
        Reflect.apply(mannWhitneyTest, undefined, [a1, b1, { bogusOption: 1 }])
      )
    ).rejects.toThrow(TypeError);
    await expect(
      Promise.resolve().then(() =>
        Reflect.apply(mannWhitneyTest, undefined, [a1, b1, { alternative: 'invalid' }])
      )
    ).rejects.toThrow(TypeError);
    await expect(
      Promise.resolve().then(() =>
        Reflect.apply(mannWhitneyTest, undefined, [a1, b1, { method: 'bogus' }])
      )
    ).rejects.toThrow(TypeError);
  });
});

describe('Rows 2 & 77: studentTTest options & ttestIndFromStats', () => {
  const { x, y, cases, from_stats } = PC.ttest_ind;

  it('matches SciPy ttest_ind for Welch, Student, Yuen trimmed, and all alternatives', () => {
    for (const equalVar of [false, true]) {
      for (const alt of ['two-sided', 'less', 'greater'] as const) {
        const ref = cases[`eq_${equalVar ? 'True' : 'False'}_${alt}`];
        const res = studentTTest(x, y, { equalVar, alternative: alt });
        expectRelClose(res.statistic, ref.tStatistic, 1e-12);
        expectRelClose(res.pValue, ref.pValue, 1e-12);
        expectRelClose(res.degreesOfFreedom, ref.df, 1e-12);
      }
    }
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const ref = cases[`trim02_${alt}`];
      const res = studentTTest(x, y, { equalVar: true, trim: 0.2, alternative: alt });
      expectRelClose(res.statistic, ref.tStatistic, 1e-12);
      expectRelClose(res.pValue, ref.pValue, 1e-12);
      expectRelClose(res.degreesOfFreedom, ref.df, 1e-12);
    }
  });

  it('matches SciPy ttest_ind_from_stats across equalVar and alternatives', () => {
    for (const equalVar of [true, false]) {
      for (const alt of ['two-sided', 'less', 'greater'] as const) {
        const ref = from_stats[`eq_${equalVar ? 'True' : 'False'}_${alt}`];
        const res = ttestIndFromStats(15.0, 2.4, 20, 13.5, 3.1, 25, {
          equalVar,
          alternative: alt,
        });
        expectRelClose(res.statistic, ref.tStatistic, 1e-12);
        expectRelClose(res.pValue, ref.pValue, 1e-12);
      }
    }
  });

  it('rejects unknown option keys, invalid trim, and preserves 2-arg object rejection', () => {
    expect(() => Reflect.apply(studentTTest, undefined, [x, y, { badKey: 1 }])).toThrow(TypeError);
    expect(() => studentTTest(x, y, { trim: 0.5 })).toThrow(RangeError);
    expect(() => studentTTest(x, y, { trim: -0.1 })).toThrow(RangeError);
    expect(() => ttestIndFromStats(1, -1, 10, 2, 1, 10)).toThrow(RangeError);
    expect(() => ttestIndFromStats(1, 1, 1, 2, 1, 10)).toThrow(RangeError);
  });
});

describe('Rows 3 & 72: wilcoxon & signedRankTest', () => {
  const { diff, zeros, cases } = PC.wilcoxon;

  it('matches SciPy wilcoxon across alternative, method, correction, and zeroMethod', () => {
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      for (const method of ['exact', 'approx'] as const) {
        const ref = cases[`diff_${alt}_${method}`];
        const res = wilcoxon(diff, undefined, { alternative: alt, method });
        expectRelClose(res.statistic, ref.statistic, 1e-12);
        expectRelClose(res.pValue, ref.pValue, 1e-12);
      }
      const refCorr = cases[`diff_${alt}_approx_corr`];
      const resCorr = wilcoxon(diff, undefined, {
        alternative: alt,
        method: 'approx',
        correction: true,
      });
      expectRelClose(resCorr.statistic, refCorr.statistic, 1e-12);
      expectRelClose(resCorr.pValue, refCorr.pValue, 1e-12);

      for (const zm of ['wilcox', 'pratt', 'zsplit'] as const) {
        const refZ = cases[`zeros_${zm}_${alt}_approx`];
        const resZ = wilcoxon(zeros, undefined, {
          alternative: alt,
          zeroMethod: zm,
          method: 'approx',
        });
        expectRelClose(resZ.statistic, refZ.statistic, 1e-12);
        expectRelClose(resZ.pValue, refZ.pValue, 1e-12);
      }
    }
    // 2-arg options overload works cleanly
    const res2Arg = wilcoxon(diff, { alternative: 'greater', method: 'exact' });
    expectRelClose(res2Arg.pValue, cases.diff_greater_exact.pValue, 1e-12);
    // signedRankTest matches wilcoxon with location shift
    const sr = signedRankTest(
      diff.map((v: number) => v + 5),
      5,
      { alternative: 'greater', method: 'exact' }
    );
    expectRelClose(sr.pValue, cases.diff_greater_exact.pValue, 1e-12);
  });

  it('preserves exact 3-key shape and rejects unknown option keys', () => {
    const base = wilcoxon(diff);
    expect(Object.keys(base).sort()).toEqual(['pValue', 'statistic', 'zStatistic']);
    expect(() => Reflect.apply(wilcoxon, undefined, [diff, { unknownKey: true }])).toThrow(
      TypeError
    );
    expect(() => Reflect.apply(wilcoxon, undefined, [diff, { zeroMethod: 'invalid' }])).toThrow(
      TypeError
    );
  });
});

describe('Row 4: andersonDarlingTest (all SciPy distributions)', () => {
  const { x, dists } = PC.anderson;

  it('matches SciPy anderson across norm, expon, logistic, gumbel_l, gumbel_r, weibull_min', () => {
    for (const dist of [
      'norm',
      'expon',
      'logistic',
      'gumbel_l',
      'gumbel_r',
      'weibull_min',
    ] as const) {
      const ref = dists[dist];
      const res = andersonDarlingTest(x, { dist });
      const tol = dist === 'weibull_min' ? 1e-5 : 1e-8;
      expectRelClose(res.statistic, ref.statistic, tol);
      expect(res.criticalValues).toBeDefined();
      expect(res.significanceLevel).toBeDefined();
      expect(res.criticalValues?.length).toBe(ref.criticalValues.length);
      for (let i = 0; i < ref.criticalValues.length; i++) {
        expectRelClose(res.criticalValues![i], ref.criticalValues[i], 1e-6);
      }
      expect(res.pValue).toBeGreaterThanOrEqual(0);
      expect(res.pValue).toBeLessThanOrEqual(1);
    }
    // Aliases gumbel and extreme1 match gumbel_l
    const g1 = andersonDarlingTest(x, { dist: 'gumbel' });
    const g2 = andersonDarlingTest(x, { dist: 'extreme1' });
    expectRelClose(g1.statistic, dists.gumbel_l.statistic, 1e-8);
    expectRelClose(g2.statistic, dists.gumbel_l.statistic, 1e-8);
  });

  it('preserves default return shape without opts and rejects unknown options', () => {
    const def = andersonDarlingTest(x);
    expect(Object.keys(def).sort()).toEqual(['pValue', 'statistic']);
    expect(() => Reflect.apply(andersonDarlingTest, undefined, [x, { dist: 'invalid' }])).toThrow(
      TypeError
    );
    expect(() => Reflect.apply(andersonDarlingTest, undefined, [x, { extra: 1 }])).toThrow(
      TypeError
    );
  });
});

describe('Row 5: anova classic & model-based Type I/II/III overload', () => {
  it('preserves classic 1-way anova and supports model-based overload', () => {
    const classic = anova([
      [1, 2, 3],
      [2, 3, 4],
      [5, 6, 7],
    ]);
    expectRelClose(classic.fStatistic, 13, 1e-12);
    expect(classic.dfBetween).toBe(2);
    expect(classic.dfWithin).toBe(6);

    const { y, fa, fb } = REF.matlab_models.anovan;
    const mod = anova(y, [fa, fb], { ssType: 3, model: 'interaction' });
    expect(mod.ssType).toBe(3);
    expect(mod.table.length).toBeGreaterThanOrEqual(5);
    expect(mod.fStatistic).toBeGreaterThan(0);
    expect(mod.pValue).toBeGreaterThanOrEqual(0);
    expect(mod.pValue).toBeLessThanOrEqual(1);
  });
});

describe('Row 7: binomialTest (alternative) & proportionCI (exact, wilson, wald)', () => {
  const { cases, ci } = PC.binomtest;

  it('matches SciPy binomtest across alternatives and fixes 4th-arg silent-ignore', () => {
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const r1 = binomialTest(7, 10, 0.5, alt);
      const r1Obj = binomialTest(7, 10, 0.5, { alternative: alt });
      expectRelClose(r1.statistic, cases[`k7_n10_p05_${alt}`].statistic, 1e-12);
      expectRelClose(r1.pValue, cases[`k7_n10_p05_${alt}`].pValue, 1e-12);
      expectRelClose(r1Obj.pValue, r1.pValue, 1e-12);

      const r2 = binomialTest(3, 12, 0.4, { alternative: alt });
      expectRelClose(r2.pValue, cases[`k3_n12_p04_${alt}`].pValue, 1e-12);
    }
    // Greater differs from two-sided
    expect(binomialTest(7, 10, 0.5, 'greater').pValue).not.toBeCloseTo(
      binomialTest(7, 10, 0.5).pValue,
      4
    );
    // Rejects unknown option keys
    expect(() => Reflect.apply(binomialTest, undefined, [7, 10, 0.5, { bogus: 1 }])).toThrow(
      TypeError
    );
  });

  it('matches SciPy proportion_ci for exact (Clopper-Pearson) and wilson', () => {
    const exactCi = proportionCI(7, 20, 0.95, 'exact');
    expectRelClose(exactCi.lower, ci.exact.lower, 1e-11);
    expectRelClose(exactCi.upper, ci.exact.upper, 1e-11);

    const wilsonCi = proportionCI(7, 20, 0.95, 'wilson');
    expectRelClose(wilsonCi.lower, ci.wilson.lower, 1e-12);
    expectRelClose(wilsonCi.upper, ci.wilson.upper, 1e-12);

    // Boundary k=0 and k=n
    expect(proportionCI(0, 20, 0.95, 'exact').lower).toBe(0);
    expect(proportionCI(20, 20, 0.95, 'exact').upper).toBe(1);
    expect(() => Reflect.apply(proportionCI, undefined, [7, 20, 0.95, 'invalid'])).toThrow(
      TypeError
    );
  });
});

describe('Rows 8 & 22: bootstrapCI (basic, BCa, multi-sample) & permutationTest (samples, pairings)', () => {
  const meanFn = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

  it('supports percentile, basic, BCa, unpaired multi-sample, and paired bootstrapCI', () => {
    const x = [1.2, 2.3, 3.1, 4.5, 5.2, 6.0, 7.1, 8.4, 9.2, 10.5];
    const y = [0.8, 1.9, 2.5, 3.8, 4.1, 5.0, 6.3, 7.2, 8.0, 9.1];
    const p = bootstrapCI(x, meanFn, { resamples: 400, seed: 42, method: 'percentile' });
    const b = bootstrapCI(x, meanFn, { resamples: 400, seed: 42, method: 'basic' });
    const bca = bootstrapCI(x, meanFn, { resamples: 400, seed: 42, method: 'BCa' });
    expect(p.lower).toBeLessThan(p.estimate);
    expect(p.upper).toBeGreaterThan(p.estimate);
    expect(b.lower).toBeLessThan(b.estimate);
    expect(b.upper).toBeGreaterThan(b.estimate);
    expect(bca.lower).toBeLessThan(bca.estimate);
    expect(bca.upper).toBeGreaterThan(bca.estimate);

    const diffMean = (a: number[], b2: number[]) => meanFn(a) - meanFn(b2);
    const multi = bootstrapCI([x, y], diffMean, { resamples: 300, seed: 7, method: 'BCa' });
    expectRelClose(multi.estimate, meanFn(x) - meanFn(y), 1e-12);
    expect(multi.lower).toBeLessThan(multi.upper);

    const paired = bootstrapCI([x, y], diffMean, {
      resamples: 300,
      seed: 7,
      paired: true,
      method: 'percentile',
    });
    expect(paired.upper - paired.lower).toBeLessThan(multi.upper - multi.lower);

    // Still rejects 2D DenseMatrix with /vector/
    expect(() =>
      Reflect.apply(bootstrapCI, undefined, [
        matrix([
          [1, 2],
          [3, 4],
        ]),
        meanFn,
        { resamples: 50, seed: 1 },
      ])
    ).toThrow(/vector/);
    expect(() => Reflect.apply(bootstrapCI, undefined, [x, meanFn, { unknownOpt: 1 }])).toThrow(
      TypeError
    );
  });

  it('supports independent, samples (paired), and pairings permutationTest matching SciPy', () => {
    const { x, y, independent, samples, pairings } = PC.permutation_exact;
    const rInd = permutationTest(x, y, (a, b) => meanFn(a) - meanFn(b), {
      resamples: 2000,
      seed: 123,
      permutationType: 'independent',
      alternative: 'two-sided',
    });
    expectRelClose(rInd.statistic, independent.statistic, 1e-12);
    expect(Math.abs(rInd.pValue - independent.pValue)).toBeLessThan(0.05);

    const rSamp = permutationTest(x, y, (a, b) => meanFn(a) - meanFn(b), {
      resamples: 1000,
      seed: 123,
      permutationType: 'samples',
      alternative: 'two-sided',
    });
    expectRelClose(rSamp.statistic, samples.statistic, 1e-12);
    expect(Math.abs(rSamp.pValue - samples.pValue)).toBeLessThan(0.05);

    const corrStat = (a: number[], b: number[]) => {
      const ma = meanFn(a);
      const mb = meanFn(b);
      let num = 0;
      let da = 0;
      let db = 0;
      for (let i = 0; i < a.length; i++) {
        num += (a[i] - ma) * (b[i] - mb);
        da += (a[i] - ma) ** 2;
        db += (b[i] - mb) ** 2;
      }
      return num / Math.sqrt(da * db);
    };
    const rPair = permutationTest([x, y], (a, b) => corrStat(a, b), {
      resamples: 1000,
      seed: 123,
      permutationType: 'pairings',
      alternative: 'greater',
    });
    expectRelClose(rPair.statistic, pairings.statistic, 1e-12);
    expect(Math.abs(rPair.pValue - pairings.pValue)).toBeLessThan(0.03);

    expect(() =>
      Reflect.apply(permutationTest, undefined, [
        x,
        y,
        (a: number[], b: number[]) => meanFn(a) - meanFn(b),
        { unknownKey: 1 },
      ])
    ).toThrow(TypeError);
  });
});

describe('Row 15 & Contingency Helpers (Rows 29, 42, 45, 56, 60, 70)', () => {
  const fe = PC.fisher_exact.cases;
  const cont = PC.contingency;

  it('matches SciPy fisher_exact for 2x2 alternatives and RxC Freeman-Halton tables', () => {
    const t22 = [
      [8, 2],
      [1, 5],
    ];
    for (const alt of ['two-sided', 'less', 'greater'] as const) {
      const r1 = fisherExact(t22, alt);
      const r2 = fisherExact(t22, { alternative: alt });
      expectRelClose(r1.oddsRatio, fe[`t22_${alt}`].oddsRatio, 1e-12);
      expectRelClose(r1.pValue, fe[`t22_${alt}`].pValue, 1e-12);
      expectRelClose(r2.pValue, r1.pValue, 1e-12);
    }
    const r23 = fisherExact(fe.t23.table);
    expectRelClose(r23.pValue, fe.t23.pValue, 1e-12);
    const r33 = fisherExact(fe.t33.table);
    expectRelClose(r33.pValue, fe.t33.pValue, 1e-12);

    expect(() => Reflect.apply(fisherExact, undefined, [t22, { bogus: 1 }])).toThrow(TypeError);
    expect(() => fisherExact(fe.t23.table, 'less')).toThrow(RangeError);
  });

  it('matches SciPy margins, expected_freq, crosstab, association, odds_ratio, relative_risk', () => {
    expect(contingencyMargins(cont.table_2d)).toEqual(cont.margins_2d);
    expect(contingencyMargins(cont.table_3d)).toEqual(cont.margins_3d);

    const exp2d = expectedFreq(cont.table_2d);
    for (let i = 0; i < exp2d.length; i++) {
      for (let j = 0; j < exp2d[i].length; j++) {
        expectRelClose(exp2d[i][j], cont.expected_2d[i][j], 1e-12);
      }
    }
    const exp3d = expectedFreq(cont.table_3d);
    expect(exp3d).toBeDefined();

    const ct = crosstab([cont.crosstab.a, cont.crosstab.b]);
    expect(ct.elements).toEqual(cont.crosstab.elements);
    expect(ct.count).toEqual(cont.crosstab.count);

    for (const m of ['cramer', 'tschuprow', 'pearson'] as const) {
      expectRelClose(
        contingencyAssociation(cont.table_2d, { method: m, correction: false }),
        cont.association[`${m}_false`],
        1e-12
      );
      expectRelClose(
        contingencyAssociation(
          [
            [12, 5],
            [4, 15],
          ],
          { method: m, correction: true }
        ),
        cont.association[`${m}_true`],
        1e-12
      );
    }

    for (const kind of ['conditional', 'sample'] as const) {
      const ref = cont.odds_ratio[kind];
      const res = oddsRatio(ref.table, { kind });
      expectRelClose(res.statistic, ref.statistic, 1e-9);
      const ci2 = res.confidenceInterval(0.95, 'two-sided');
      expectRelClose(ci2.low, ref.ci_two[0], 1e-7);
      expectRelClose(ci2.high, ref.ci_two[1], 1e-7);
      const ciL = res.confidenceInterval(0.95, 'less');
      expect(ciL.low).toBe(0);
      expectRelClose(ciL.high, ref.ci_less[1], 1e-7);
      const ciG = res.confidenceInterval(0.95, 'greater');
      expectRelClose(ciG.low, ref.ci_greater[0], 1e-7);
      expect(ciG.high).toBe(Infinity);
    }

    // Zero-cell oddsRatio edge cases
    expect(
      oddsRatio(
        [
          [0, 5],
          [3, 4],
        ],
        { kind: 'conditional' }
      ).statistic
    ).toBe(0);
    expect(
      oddsRatio(
        [
          [5, 0],
          [3, 4],
        ],
        { kind: 'conditional' }
      ).statistic
    ).toBe(Infinity);

    const rr = relativeRisk(
      cont.relative_risk.exposed_cases,
      cont.relative_risk.exposed_total,
      cont.relative_risk.control_cases,
      cont.relative_risk.control_total
    );
    expectRelClose(rr.relativeRisk, cont.relative_risk.relativeRisk, 1e-12);
    const rrCi = rr.confidenceInterval(0.95);
    expectRelClose(rrCi.low, cont.relative_risk.ci_95[0], 1e-12);
    expectRelClose(rrCi.high, cont.relative_risk.ci_95[1], 1e-12);

    // Invalid inputs
    expect(() => relativeRisk(10, 5, 2, 10)).toThrow(RangeError);
    expect(() =>
      oddsRatio([
        [1, 2, 3],
        [4, 5, 6],
      ])
    ).toThrow(RangeError);
    expect(() =>
      Reflect.apply(contingencyAssociation, undefined, [cont.table_2d, { method: 'bad' }])
    ).toThrow(TypeError);
  });

  it('rejects non-string center object in leveneTest (silent-ignore repro)', () => {
    const g = [
      [1, 2, 3, 4],
      [2, 4, 6, 9],
      [1, 1, 2, 8],
    ];
    expect(() => Reflect.apply(leveneTest, undefined, [g, { center: 'median' }])).toThrow(
      TypeError
    );
  });
});
