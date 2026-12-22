import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  RepeatedMeasuresModel,
  anovan,
  canoncorr,
  canonvars,
  coeftest,
  dummyvar,
  fitrm,
  groupmeans,
  manova,
  manova1,
  margmean,
  mauchly,
  ranova,
  sphericityEpsilon,
  varianceComponent,
} from '@danielsimonjr/mathts-statistics';
import { ols } from '@danielsimonjr/mathts-functions';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REF = JSON.parse(readFileSync(join(__dirname, 'parity-1686-ref.json'), 'utf8'));
const ML = REF.matlab_models;

function expectRelClose(actual: number, expected: number, relTol = 1e-10, absTol = 1e-11): void {
  expect(Number.isFinite(actual)).toBe(true);
  const diff = Math.abs(actual - expected);
  const scale = Math.max(Math.abs(expected), 1);
  expect(diff).toBeLessThanOrEqual(Math.max(absTol, relTol * scale));
}

describe('MATLAB ANOVA Models, Dummy Encoding, Marginal Means & Variance Components (Rows 6, 11, 13, 17, 20, 25)', () => {
  it('encodes categorical columns cleanly with dummyvar', () => {
    const d1 = dummyvar(['b', 'a', 'b', 'c']);
    expect(d1).toEqual([
      [0, 1, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    // Multi-column input: n observations x k factor columns (MATLAB convention)
    const d2 = dummyvar([
      ['A', 1],
      ['B', 2],
      ['A', 1],
    ]);
    expect(d2.length).toBe(3);
    expect(d2[0].length).toBe(4);
    expect(() => dummyvar([])).toThrow(RangeError);
  });

  it('computes exact per-group statistics with groupmeans', () => {
    const res = groupmeans([10, 12, 20, 22, 24], ['A', 'A', 'B', 'B', 'B']);
    expect(res.length).toBe(2);
    expect(res[0].group).toEqual(['A']);
    expectRelClose(res[0].mean, 11, 1e-12);
    expect(res[0].count).toBe(2);
    expectRelClose(res[1].mean, 22, 1e-12);
    expect(res[1].count).toBe(3);

    const res2 = groupmeans(ML.anovan.y, [ML.anovan.fa, ML.anovan.fb]);
    expect(res2.length).toBe(4);
    expect(() => groupmeans([], ['A'])).toThrow(RangeError);
  });

  it('matches exact Type I, Type II, and Type III SS on unbalanced 2-way anovan', () => {
    const { y, fa, fb, sse, dfError, type1, type2, type3 } = ML.anovan;
    for (const [ssType, expectedRows] of [
      [1, type1],
      [2, type2],
      [3, type3],
    ] as const) {
      const r = anovan(y, [fa, fb], {
        ssType,
        model: 'interaction',
        varnames: ['A', 'B'],
      });
      expectRelClose(r.sse, sse, 1e-11);
      expect(r.dfError).toBe(dfError);
      for (let i = 0; i < 3; i++) {
        expectRelClose(r.table[i].sumSq, expectedRows[i].sumSq, 1e-10);
        expect(r.table[i].df).toBe(expectedRows[i].df);
        expectRelClose(r.table[i].fStatistic, expectedRows[i].f, 1e-10);
        expectRelClose(r.table[i].pValue, expectedRows[i].pValue, 1e-10);
      }
    }

    // Linear model (main effects only)
    const rLin = anovan(y, [fa, fb], { model: 'linear', ssType: 3 });
    expect(rLin.table.length).toBe(4); // A, B, Error, Total

    // Rejects unknown option keys
    expect(() => Reflect.apply(anovan, undefined, [y, [fa, fb], { bogus: 1 }])).toThrow(TypeError);
  });

  it('matches exact OLS linear hypothesis F-test in coeftest', () => {
    const { X, y, H, c, fStatistic, pValue, df1, df2 } = ML.coeftest;
    // Strip leading intercept column for ols(..., true) which adds intercept internally,
    // or pass designMatrix directly with fit coefficients & residuals
    const xFeatures = X.map((row: number[]) => row.slice(1));
    const fit = ols(xFeatures, y, { intercept: true });
    const model = {
      coefficients: fit.coefficients,
      residuals: fit.residuals,
      designMatrix: X,
    };
    const r = coeftest(model, H, c);
    expectRelClose(r.fStatistic, fStatistic, 1e-11);
    expectRelClose(r.pValue, pValue, 1e-11);
    expect(r.df1).toBe(df1);
    expect(r.df2).toBe(df2);
    // Default H (tests all non-intercept coefficients) matches H_ct here
    const rDef = coeftest(model);
    expectRelClose(rDef.fStatistic, fStatistic, 1e-11);
    expectRelClose(rDef.pValue, pValue, 1e-11);
  });

  it('computes least-squares marginal means and CIs with margmean', () => {
    const { y, fa, fb } = ML.anovan;
    const modelInt = anovan(y, [fa, fb], { model: 'interaction', ssType: 3 });
    const mmInt = margmean(modelInt, [0]);
    expect(mmInt.length).toBe(2);
    // Unbalanced design: cell means are A1B1=11, A1B2=16 => margmean(A1)=13.5; A2B1=21, A2B2=27 => margmean(A2)=24
    expectRelClose(mmInt[0].mean, 13.5, 1e-10);
    expectRelClose(mmInt[1].mean, 24.0, 1e-10);
    for (const entry of mmInt) {
      expect(entry.lower).toBeLessThan(entry.mean);
      expect(entry.upper).toBeGreaterThan(entry.mean);
      expect(entry.stdErr).toBeGreaterThan(0);
    }
    expect(() => margmean(modelInt, [5])).toThrow(RangeError);
  });

  it('matches exact balanced random-effects ANOVA and REML in varianceComponent', () => {
    const { y, group, betweenVariance, residualVariance, icc } = ML.varianceComponent;
    const rAnova = varianceComponent(y, group, { method: 'anova' });
    expectRelClose(rAnova.between, betweenVariance, 1e-12);
    expectRelClose(rAnova.within, residualVariance, 1e-12);
    expectRelClose(rAnova.icc, icc, 1e-12);

    const rReml = varianceComponent(y, group, { method: 'reml' });
    // On balanced 1-way with positive between-group variance, REML equals ANOVA MoM
    expectRelClose(rReml.between, betweenVariance, 1e-6);
    expectRelClose(rReml.within, residualVariance, 1e-6);
    expect(() =>
      Reflect.apply(varianceComponent, undefined, [y, group, { method: 'bad' }])
    ).toThrow(TypeError);
  });
});

describe('MATLAB MANOVA & Canonical Correlation (Rows 9, 10, 18, 19)', () => {
  it('matches exact E^{-1} H eigenvalues and all four MANOVA statistics in manova1 & manova', () => {
    const { Y, group, eigenvalues, pillai, wilks, hotellingLawley, roy } = ML.manova1;
    const r1 = manova1(Y, group);
    expect(r1.d).toBe(2);
    expect(r1.eigenval.length).toBe(2);
    expectRelClose(r1.eigenval[0], eigenvalues[0], 1e-9);
    expectRelClose(r1.eigenval[1], eigenvalues[1], 1e-9);
    expectRelClose(r1.stats.pillai.statistic, pillai, 1e-10);
    expectRelClose(r1.stats.wilks.statistic, wilks, 1e-10);
    expectRelClose(r1.stats.hotellingLawley.statistic, hotellingLawley, 1e-10);
    expectRelClose(r1.stats.roy.statistic, roy, 1e-10);
    expect(r1.p[0]).toBeLessThan(1e-4);

    // canonvars extracts canonical variates from manova1 or (Y, group)
    const cv = canonvars(Y, group);
    expect(cv.scores.length).toBe(Y.length);
    expect(cv.scores[0].length).toBe(2);
    expectRelClose(cv.values[0], eigenvalues[0], 1e-9);
    const cvFromRes = canonvars(r1);
    expectRelClose(cvFromRes.values[0], eigenvalues[0], 1e-9);

    // Multi-factor manova
    const rMulti = manova(Y, [group], { varnames: ['Group'] });
    expect(rMulti.effects.length).toBe(1);
    expectRelClose(rMulti.effects[0].pillai.statistic, pillai, 1e-10);
    expectRelClose(rMulti.effects[0].wilks.statistic, wilks, 1e-10);
    expectRelClose(rMulti.effects[0].hotellingLawley.statistic, hotellingLawley, 1e-10);
    expectRelClose(rMulti.effects[0].roy.statistic, roy, 1e-10);
  });

  it('matches exact canonical correlations and Wilks lambda in canoncorr', () => {
    const { X, Y, r, wilks } = ML.canoncorr;
    const res = canoncorr(X, Y);
    expect(res.r.length).toBe(2);
    expectRelClose(res.r[0], r[0], 1e-10);
    expectRelClose(res.r[1], r[1], 1e-10);
    expectRelClose(res.stats.wilks[0], wilks[0], 1e-10);
    expectRelClose(res.stats.wilks[1], wilks[1], 1e-10);
    expect(res.U.length).toBe(X.length);
    expect(res.V.length).toBe(Y.length);
    expect(res.A.length).toBe(2);
    expect(res.B.length).toBe(2);
    expect(() => canoncorr(X.slice(0, 5), Y)).toThrow(RangeError);
  });
});

describe('MATLAB Repeated Measures, Mauchly & Sphericity Epsilon (Rows 14, 16, 21, 23, 24)', () => {
  it('matches exact Mauchly W, GG/HF/LB epsilons, and ranova F and adjusted p-values', () => {
    const { Y, mauchly: refM, epsilon: refE, ranova: refR } = ML.repeated_measures;
    const rm = fitrm(Y, { withinName: 'Time' });
    expect(rm).toBeInstanceOf(RepeatedMeasuresModel);

    const m = mauchly(rm);
    expectRelClose(m.W, refM.W, 1e-9);
    expectRelClose(m.chiStat, refM.chiSquare, 1e-9);
    expect(m.df).toBe(refM.df);
    expectRelClose(m.pValue, refM.pValue, 1e-9);

    const eps = sphericityEpsilon(rm);
    expectRelClose(eps.greenhouseGeisser, refE.greenhouseGeisser, 1e-10);
    expectRelClose(eps.huynhFeldt, refE.huynhFeldt, 1e-10);
    expectRelClose(eps.lowerBound, refE.lowerBound, 1e-12);
    // Method delegation on RepeatedMeasuresModel matches free functions
    expectRelClose(rm.epsilon().greenhouseGeisser, eps.greenhouseGeisser, 1e-12);
    expectRelClose(rm.mauchly().W, m.W, 1e-12);

    const ra = ranova(rm);
    const timeRow = ra.table.find((row) => row.source === '(Intercept):Time');
    const errRow = ra.table.find((row) => row.source === 'Error(Time)');
    expect(timeRow).toBeDefined();
    expect(errRow).toBeDefined();
    expectRelClose(timeRow!.sumSq, refR.ssWithin, 1e-10);
    expect(timeRow!.df).toBe(refR.dfWithin);
    expectRelClose(errRow!.sumSq, refR.ssError, 1e-10);
    expect(errRow!.df).toBe(refR.dfError);
    expectRelClose(timeRow!.fStatistic, refR.f, 1e-10);
    expectRelClose(timeRow!.pValue, refR.pValue, 1e-10);
    expectRelClose(timeRow!.pValueGG, refR.pValueGG, 1e-9);
    expectRelClose(timeRow!.pValueHF, refR.pValueHF, 1e-9);
    expectRelClose(timeRow!.pValueLB, refR.pValueLB, 1e-9);

    // Mixed design with between-subjects factor
    const rmMixed = fitrm(Y, {
      betweenFactors: ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'],
      betweenNames: ['Treatment'],
      withinName: 'Visit',
    });
    const raMixed = rmMixed.ranova();
    expect(raMixed.table.some((row) => row.source === 'Treatment:Visit')).toBe(true);
    expect(rmMixed.mauchly().W).toBeGreaterThan(0);
    expect(() => fitrm([[1, 2]])).toThrow(RangeError);
  });
});
