/**
 * Differential oracle tests for nlinfit, nlparci, nlpredci, NonLinearModel, fitnlm and
 * profileLikelihood (#1643).
 *
 * Expected values are pinned by ./curve-regression-ref.py (SciPy least_squares, t, F and chi2
 * quantiles; statsmodels OLS for the linear case). The first data set is the Hougen-Watson
 * example of the MATLAB documentation of nlinfit.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  fitnlm,
  nlinfit,
  nlparci,
  nlpredci,
  NonLinearModel,
  profileLikelihood,
} from '../../../src/index.js';
import { expectClose } from './closeness.js';

type Table<K extends string, M extends string = never> = Record<K, number[]> &
  Record<M, number[][]>;
interface Ref {
  hougen: Table<
    'y' | 'start' | 'beta' | 'pred' | 'curve' | 'observation' | 'curveSim' | 'observationSim',
    'X' | 'cov' | 'ci' | 'ci90' | 'at'
  > & { mse: number };
  decay: Table<
    | 'x'
    | 'y'
    | 'w'
    | 'beta'
    | 'se'
    | 'pvalue'
    | 'leverage'
    | 'grid'
    | 'pred'
    | 'curve'
    | 'observation'
    | 'curveSim'
    | 'observationSim'
    | 'profileAt'
    | 'profile'
    | 'profileCI',
    'cov' | 'ci'
  > &
    Record<
      'sse' | 'sst' | 'mse' | 'logl' | 'r2' | 'adj' | 'aic' | 'bic' | 'aicc' | 'caic' | 'F' | 'pF',
      number
    >;
  ols: Table<
    'x' | 'y' | 'params' | 'bse' | 'tvalues' | 'pvalues' | 'cooks' | 'studentized' | 'standardized'
  > &
    Record<'llf' | 'aic' | 'bic' | 'fvalue' | 'fp' | 'r2' | 'adj', number>;
}
const ref = JSON.parse(
  readFileSync(new URL('./curve-regression-ref.json', import.meta.url), 'utf8')
) as Ref;

const transpose = (m: readonly (readonly number[])[]): number[][] =>
  m[0].map((_, j) => m.map((r) => r[j]));

describe('nlinfit, nlparci, nlpredci', () => {
  const { X, y, start } = ref.hougen;
  const hougen = (b: number[], x: number[]): number =>
    (b[0] * x[1] - x[2] / b[4]) / (1 + b[1] * x[0] + b[2] * x[1] + b[3] * x[2]);
  const fit = nlinfit(X, y, hougen, start);

  it('fits a model with three predictors', () => {
    expectClose(fit.beta, ref.hougen.beta, 1e-9);
    expectClose(fit.CovB, ref.hougen.cov, 1e-8);
    expectClose(fit.MSE, ref.hougen.mse, 1e-10);
    expect(fit.dfe).toBe(8);
    expect(fit.converged).toBe(true);
    fit.R.forEach((r, i) => expect(r).toBeCloseTo(y[i] - hougen(fit.beta, X[i]), 12));
  });

  it('gives confidence intervals from the covariance or the Jacobian', () => {
    const { beta, R, CovB, J } = fit;
    expectClose(transpose(nlparci(beta, R, { covar: CovB })), ref.hougen.ci, 1e-8);
    expectClose(transpose(nlparci(beta, R, { jacobian: J, alpha: 0.1 })), ref.hougen.ci90, 1e-8);
  });

  it('gives prediction intervals', () => {
    const { beta, R, CovB, J } = fit;
    const at = ref.hougen.at;
    const delta = (o: object): number[] =>
      nlpredci(hougen as never, at, beta, R, { jacobian: J, ...o }).delta;
    expectClose(
      nlpredci(hougen as never, at, beta, R, { covar: CovB, mse: fit.MSE }).ypred,
      ref.hougen.pred,
      1e-9
    );
    expectClose(delta({}), ref.hougen.curve, 1e-8);
    expectClose(delta({ predOpt: 'observation' }), ref.hougen.observation, 1e-8);
    expectClose(delta({ simOpt: true }), ref.hougen.curveSim, 1e-8);
    expectClose(delta({ simOpt: true, predOpt: 'observation' }), ref.hougen.observationSim, 1e-8);
  });

  it('applies weights and omits NaN responses', () => {
    const { x, y: yd, w, beta, cov } = ref.decay;
    const model = (b: number[], t: number): number => b[0] * Math.exp(-b[1] * t) + b[2];
    const a = nlinfit(x, yd, model, [1, 1, 1], { weights: w });
    expectClose(a.beta, beta, 1e-9);
    expectClose(a.CovB, cov, 1e-8);
    const b = nlinfit([...x, 3.3], [...yd, NaN], model, [1, 1, 1], { weights: [...w, 1] });
    expectClose(b.beta, beta, 1e-9);
  });

  it('checks the input', () => {
    const line = (b: number[], x: number): number => b[0] + b[1] * x;
    expect(() => nlinfit([], [], line, [1, 1])).toThrow(RangeError);
    expect(() => nlinfit([1, 2, 3], [1, 2], line, [1, 1])).toThrow(RangeError);
    expect(() => nlinfit([1, 2, 3], [1, Infinity, 2], line, [1, 1])).toThrow(RangeError);
    expect(() => nlinfit([1, 2, 3], [1, 2, 4], 'x' as never, [1, 1])).toThrow(TypeError);
    expect(() => nlinfit([1, 2, 3], ['a', 2, 4] as never, line, [1, 1])).toThrow(TypeError);
    expect(() => nlparci([1, 1], [0.1, 0.2, 0.3], {})).toThrow();
    expect(() =>
      nlparci([1, 1], [0.1, 0.2, 0.3], {
        alpha: 2,
        covar: [
          [1, 0],
          [0, 1],
        ],
      })
    ).toThrow(RangeError);
  });
});

describe('fitnlm and NonLinearModel', () => {
  const d = ref.decay;
  const mdl = fitnlm(d.x, d.y, 'b1 * exp(-b2 * x) + b3', [1, 1, 1], { weights: d.w });

  it('estimates coefficients with inference', () => {
    expect(mdl).toBeInstanceOf(NonLinearModel);
    expect(mdl.coefficients.map((c) => c.name)).toEqual(['b1', 'b2', 'b3']);
    expectClose(mdl.beta, d.beta, 1e-9);
    expectClose(
      mdl.coefficients.map((c) => c.se),
      d.se,
      1e-8
    );
    expectClose(
      mdl.coefficients.map((c) => c.pValue),
      d.pvalue,
      1e-7
    );
    expectClose(transpose(mdl.coefCI()), d.ci, 1e-8);
    expectClose(
      [mdl.sse, mdl.sst, mdl.mse, mdl.logLikelihood],
      [d.sse, d.sst, d.mse, d.logl],
      1e-10
    );
    expectClose([mdl.rSquared.ordinary, mdl.rSquared.adjusted], [d.r2, d.adj], 1e-11);
    const { AIC, AICc, BIC, CAIC } = mdl.modelCriterion;
    expectClose([AIC, AICc, BIC, CAIC], [d.aic, d.aicc, d.bic, d.caic], 1e-10);
    expectClose([mdl.fTest.fStat, mdl.fTest.pValue], [d.F, d.pF], 1e-9);
    expectClose(mdl.diagnostics.leverage, d.leverage, 1e-8);
  });

  it('predicts with pointwise and simultaneous limits', () => {
    const p = (o: object): { ypred: number[]; half: number[] } => {
      const r = mdl.predict(d.grid, o);
      return { ypred: r.ypred, half: r.yci.map(([a, b]) => (b - a) / 2) };
    };
    expectClose(p({}).ypred, d.pred, 1e-9);
    expectClose(p({}).half, d.curve, 1e-8);
    expectClose(p({ prediction: 'observation' }).half, d.observation, 1e-8);
    expectClose(p({ simultaneous: true }).half, d.curveSim, 1e-8);
    expectClose(p({ prediction: 'observation', simultaneous: true }).half, d.observationSim, 1e-8);
    expectClose(mdl.feval(d.grid), d.pred, 1e-9);
  });

  it('profiles the likelihood of a coefficient', () => {
    const r = profileLikelihood(mdl, 'b2', { coefficientValues: d.profileAt });
    expect(r.PV).toEqual(d.profileAt);
    expectClose(r.LV, d.profile, 1e-9);
    expectClose(profileLikelihood(mdl, 1).CI, d.profileCI, 1e-7);
    expect(() => profileLikelihood(mdl, 'c')).toThrow(RangeError);
  });

  it('agrees with ordinary least squares for a linear model', () => {
    const o = ref.ols;
    const m = fitnlm(o.x, o.y, (b, x) => b[0] + b[1] * x, [0, 0]);
    expectClose(m.beta, o.params, 1e-10);
    expectClose(
      m.coefficients.map((c) => c.se),
      o.bse,
      1e-9
    );
    expectClose(
      m.coefficients.map((c) => c.tStat),
      o.tvalues,
      1e-9
    );
    expectClose(
      m.coefficients.map((c) => c.pValue),
      o.pvalues,
      1e-8
    );
    expectClose(m.logLikelihood, o.llf, 1e-10);
    // statsmodels counts the two coefficients, as MATLAB does.
    expectClose([m.modelCriterion.AIC, m.modelCriterion.BIC], [o.aic, o.bic], 1e-10);
    expectClose([m.fTest.fStat, m.fTest.pValue], [o.fvalue, o.fp], 1e-8);
    expectClose(m.diagnostics.cooksDistance, o.cooks, 1e-8);
    expectClose(m.residuals.studentized, o.studentized, 1e-8);
    expectClose(m.residuals.standardized, o.standardized, 1e-8);
    const [total, model, residual] = m.anova();
    expect([total.source, model.source, residual.source]).toEqual(['Total', 'Model', 'Residual']);
    expectClose(model.sumSq + residual.sumSq, total.sumSq, 1e-12);
    // The squared t statistic is the F statistic of the contrast.
    expectClose(m.coefTest([[0, 1]]).fStat, o.tvalues[1] ** 2, 1e-8);
  });

  it('excludes observations', () => {
    const o = ref.ols;
    const line = (b: number[], x: number): number => b[0] + b[1] * x;
    const y = [...o.y, 1000];
    const m = fitnlm([...o.x, 11], y, line, [0, 0], { exclude: [10] });
    expect(m.numObservations).toBe(10);
    expectClose(m.beta, o.params, 1e-10);
    expect(m.residuals.studentized[10]).toBeNaN();
  });
});
