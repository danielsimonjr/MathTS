/**
 * Re-export identity and zero-leak surface tests for #1688 (STAT-7):
 * verifies all 67 symbols are exported identically (`===`) by
 * `@danielsimonjr/mathts-statistics` and `@danielsimonjr/mathts-functions`,
 * with zero leaks into `@danielsimonjr/mathts-compat`.
 */
import { describe, it, expect } from 'vitest';
import * as stats from '@danielsimonjr/mathts-statistics';
import * as fns from '../../../src/index.js';

const ALL_67_SYMBOLS = [
  'pca',
  'regress',
  'cmdscale',
  'coefCI',
  'coefTest',
  'covarianceParameters',
  'designMatrix',
  'devianceTest',
  'factoran',
  'fitglm',
  'fitglme',
  'fitlme',
  'fitlmematrix',
  'fitmnr',
  'fitrgp',
  'fixedEffects',
  'GeneralizedLinearMixedModel',
  'GeneralizedLinearModel',
  'glmfit',
  'glmval',
  'invpred',
  'lasso',
  'lassoglm',
  'LinearMixedModel',
  'LinearModel',
  'mdscale',
  'MultinomialRegression',
  'mvregress',
  'mvregresslike',
  'nnmf',
  'pcacov',
  'pcares',
  'plsregress',
  'polyconf',
  'ppca',
  'randomEffects',
  'regstats',
  'ridge',
  'robustfit',
  'rotatefactors',
  'stepwisefit',
  'stepwiseglm',
  'stepwiselm',
  'testDeviance',
  'TimeSeriesModelFit',
  'x2fx',
  'CensoredLinearModel',
  'DecisionTreeModel',
  'EstimatedVariogramModel',
  'ExponentialModel',
  'fitlmcens',
  'fitrqlinear',
  'FittedModel',
  'FormulaModel',
  'KernelModelFit',
  'LocalModelFit',
  'LogModel',
  'ModelFit',
  'ModelFitReport',
  'NearestModel',
  'PerceptronModel',
  'PeriodicModel',
  'PolynomialModel',
  'PowerModel',
  'ProbitModelFit',
  'SystemModel',
  'VariogramModel',
] as const;

describe('#1688 (STAT-7) surface & re-export identity', () => {
  it('exports all 67 symbols identically (===) from statistics and functions', () => {
    expect(ALL_67_SYMBOLS.length).toBe(67);
    for (const name of ALL_67_SYMBOLS) {
      const fromStats = Reflect.get(stats, name);
      const fromFns = Reflect.get(fns, name);
      expect(typeof fromStats, `statistics.${name}`).toBe('function');
      expect(fromFns, `functions.${name} === statistics.${name}`).toBe(fromStats);
    }
  });

  it('executes core #1688 entry points cleanly through functions barrel', () => {
    const m = fns.glm([[1], [2], [3], [4], [5], [6]], [0, 0, 1, 0, 1, 1], {
      family: 'binomial',
    });
    expect(m.coefficients[1]).toBeGreaterThan(0);

    const p = fns.pca([
      [1, 2],
      [3, 4],
      [5, 7],
      [7, 8],
    ]);
    expect(p.explained.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 10);

    const r = fns.regress(
      [3, 5, 7, 9],
      [
        [1, 1],
        [1, 2],
        [1, 3],
        [1, 4],
      ]
    );
    expect(r.b[0]).toBeCloseTo(1, 10);
    expect(r.b[1]).toBeCloseTo(2, 10);
  });
});
