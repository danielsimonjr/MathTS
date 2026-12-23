/**
 * Comprehensive differential oracle & parity test suite for GitHub issue #1683
 * (`STAT-4-p1`: Descriptive statistics completion, part 1/3 — all 90 rows).
 *
 * Expected values are pinned in `descriptive-1683-ref.json`, generated offline by
 * `descriptive-1683-ref.py` using NumPy 2.5.5, SciPy 1.18.1, SymPy 1.14.0, and mpmath 1.3.0.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as stats from '@danielsimonjr/mathts-statistics';
import * as funcs from '@danielsimonjr/mathts-functions';
import {
  // P0 partial / missing
  corr,
  cov,
  Interpolation,
  InterquartileRange,
  iqr,
  kurtosis,
  max,
  maxWithIndex,
  mean,
  median,
  min,
  minWithIndex,
  mldivide,
  mode,
  mrdivide,
  prctile,
  quantile,
  quantileSeq,
  Quartiles,
  rankdata,
  RootMeanSquare,
  skewness,
  std,
  variance,
  xcorr,
  zscore,
  // P1 & P2 missing / partial
  binned_statistic,
  binned_statistic_2d,
  binned_statistic_dd,
  bounds,
  boxcox,
  boxcox_llf,
  boxcox_normmax,
  boxcox_normplot,
  CentralFeature,
  cholcov,
  ComponentMeasurements,
  corrcoef,
  corrcov,
  Counts,
  crosstab,
  Cumulant,
  Dendrogram,
  ecdf,
  EditDistance,
  EmptySpaceF,
  entropy,
  EventSeries,
  FindFormula,
  fit,
  grpstats,
  hist,
  histogram,
  kde,
  mad,
  mape,
  maxk,
  MeanPointDensity,
  median_abs_deviation,
  mink,
  MinMax,
  nearcorr,
  partialcorr,
  partialcorri,
  percentileofscore,
  rms,
  rmse,
  robustcov,
  SequenceCount,
  SpatialMedian,
  tabulate,
  TimeSeries,
  TimeSeriesForecast,
  trimmedMean,
  trimmean,
  xcov,
  statsAbs,
  rvAbs,
  AbsoluteCorrelation,
  AlternativeHypothesis,
  AnomalyDetection,
  Association,
  AugmentedSymmetricPolynomial,
  BarlowProschanImportance,
  bayes_mvs,
  BesagL,
  BinnedVariogramList,
  BiweightLocation,
  BiweightMidvariance,
  BlomqvistBeta,
  boxplot,
  boxplotgraph,
  ClusterDissimilarityFunction,
  ClusteringMeasurements,
  ConfidenceLevel,
  ConfidenceTransform,
  normalDist,
  exponentialDist,
  type NumpyQuantileMethod,
  type BinnedStatisticKind,
  type LinkageMethod,
  type PercentileOfScoreKind,
  type RankDataMethod,
} from '@danielsimonjr/mathts-statistics';

interface RefFixture {
  versions: { numpy: string; scipy: string; sympy: string; mpmath: string };
  pchip: {
    repro_xs: number[];
    repro_ys: number[];
    repro_eval: number[];
    repro_vals: number[];
    repro_derivs: number[];
    nonuniform_xs: number[];
    nonuniform_ys: number[];
    nonuniform_eval: number[];
    nonuniform_vals: number[];
  };
  cov: {
    X: number[][];
    fweights: number[];
    aweights: number[];
    rowvar_false: number[][];
    rowvar_true: number[][];
    bias_true: number[][];
    ddof_2: number[][];
    with_fweights: number[][];
    with_aweights: number[][];
    with_both: number[][];
    two_vec_matrix: number[][];
    corrcoef_two_vec: number[][];
    corrcoef_rowvar_true: number[][];
    corrcoef_rowvar_false: number[][];
  };
  quantile: {
    data: number[];
    probs: number[];
    methods: Record<string, number[]>;
  };
  iqr: {
    data: number[];
    default: number;
    rng_10_90: number;
    scale_normal: number;
    scale_2_5: number;
    lower: number;
    hazen: number;
    omit_nan: number;
  };
  moments: {
    data: number[];
    skew_biased: number;
    skew_unbiased: number;
    kurt_fisher_biased: number;
    kurt_pearson_biased: number;
    kurt_fisher_unbiased: number;
    kurt_pearson_unbiased: number;
    zscore_ddof0: number[];
    zscore_ddof1: number[];
    rank_data: number[];
    rankdata: Record<string, number[]>;
    rank_nan: (number | string)[];
    rankdata_omit: (number | string)[];
  };
  entropy: {
    pk: number[];
    qk: number[];
    pk_unnorm: number[];
    nats: number;
    base2: number;
    base10: number;
    unnorm_nats: number;
    kl_nats: number;
    kl_base2: number;
  };
  ecdf: {
    data: number[];
    quantiles: number[];
    probabilities: number[];
    sf_probabilities: number[];
    ci_linear_low: (number | string)[];
    ci_linear_high: (number | string)[];
    ci_loglog_low: (number | string)[];
    ci_loglog_high: (number | string)[];
  };
  binned: {
    x: number[];
    y: number[];
    v: number[];
    d1: Record<string, { statistic: (number | string)[]; edges: number[]; binnumber: number[] }>;
    d2: {
      statistic: (number | string)[][];
      x_edge: number[];
      y_edge: number[];
      binnumber: number[];
      sum_statistic: number[][];
      expanded_binnumber: [number[], number[]];
    };
    dd: {
      sample: number[][];
      statistic: (number | string)[];
      shape: number[];
      edges: number[][];
      binnumber: number[];
    };
  };
  boxcox: {
    data: number[];
    llf_0: number;
    llf_0_5: number;
    llf_neg0_5: number;
    normmax_pearsonr: number;
    normmax_mle: number;
    transformed_0_5: number[];
    transformed_0: number[];
    mle_lambda: number;
    mle_transformed: number[];
    mle_ci: [number, number];
    normplot_lmbdas: number[];
    normplot_ppcc: number[];
  };
  percentileofscore: {
    data: number[];
    score_3: Record<string, number>;
    score_2_5: Record<string, number>;
    score_0: Record<string, number>;
    score_6: Record<string, number>;
  };
  mad: {
    data: number[];
    raw: number;
    normal: number;
    scale_2: number;
    center_mean: number;
    omit_nan: number;
  };
  bayes_mvs: {
    data: number[];
    alpha90: {
      mean: { statistic: number; minmax: [number, number] };
      var: { statistic: number; minmax: [number, number] };
      std: { statistic: number; minmax: [number, number] };
    };
    alpha95: {
      mean: { statistic: number; minmax: [number, number] };
      var: { statistic: number; minmax: [number, number] };
      std: { statistic: number; minmax: [number, number] };
    };
  };
  statsAbs: {
    mu: number;
    sigma: number;
    pdf_1: number;
    pdf_3: number;
    cdf_1: number;
    cdf_3: number;
    quantile_0_5: number;
    quantile_0_9: number;
    mean: number;
    variance: number;
  };
  dendrogram: {
    points: number[][];
    methods: Record<string, number[][]>;
  };
  div: {
    A_sq: number[][];
    b_sq: number[];
    mldivide_sq: number[];
    A_over: number[][];
    b_over: number[];
    mldivide_over: number[];
    A_mr: number[][];
    B_mr: number[][];
    mrdivide: number[][];
  };
  xcorr: {
    x: number[];
    y: number[];
    lags: number[];
    none: number[];
    biased: number[];
    unbiased: number[];
    coeff: number[];
    xcov_none: number[];
  };
  symbolic: {
    data: number[];
    cumulants_1_to_5: number[];
    aug_2: number;
    aug_1_1: number;
    aug_2_1: number;
    aug_1_1_1: number;
    aug_3_1_1: number;
  };
  barlow_proschan: {
    rates: number[];
    series: number[];
    parallel: number[];
    two_of_three: number[];
  };
  partialcorr: {
    matrix: number[][];
    rho_01_given_23: number;
    pval_01_given_23: number;
  };
  crosstab: {
    x: string[];
    y: number[];
    table: number[][];
    chi2: number;
    pValue: number;
  };
  wolfram_robust: {
    bw_x: number[];
    biweight_location_c6: number;
    biweight_midvariance_c9: number;
    ac_u: number[];
    ac_v: number[];
    absolute_correlation: number;
    blomqvist_beta: number;
  };
  spatial_median: {
    points: number[][];
    median: number[];
  };
  kde: {
    data: number[];
    grid: number[];
    scott_bandwidth: number;
    scott_density: number[];
  };
}

const REF = JSON.parse(
  readFileSync(new URL('./descriptive-1683-ref.json', import.meta.url), 'utf8')
) as RefFixture;

function toNum(v: number | string): number {
  if (typeof v === 'number') return v;
  if (v === 'NaN') return NaN;
  if (v === 'Infinity') return Number.POSITIVE_INFINITY;
  if (v === '-Infinity') return Number.NEGATIVE_INFINITY;
  return Number(v);
}

function expectClose(actual: number, expected: number, relTol = 1e-11, absTol = 1e-12): void {
  if (Number.isNaN(expected)) {
    expect(Number.isNaN(actual)).toBe(true);
    return;
  }
  const diff = Math.abs(actual - expected);
  const bound = Math.max(absTol, relTol * Math.abs(expected));
  expect(diff).toBeLessThanOrEqual(bound);
}

function expectArrayClose(
  actual: readonly number[],
  expected: readonly (number | string)[],
  relTol = 1e-11,
  absTol = 1e-12
): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < actual.length; i++) {
    expectClose(actual[i], toNum(expected[i]), relTol, absTol);
  }
}

function expectMatrixClose(
  actual: readonly (readonly number[])[],
  expected: readonly (readonly (number | string)[])[],
  relTol = 1e-11,
  absTol = 1e-12
): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < actual.length; i++) {
    expectArrayClose(actual[i], expected[i], relTol, absTol);
  }
}

describe('#1683 STAT-4-p1: Descriptive statistics completion (90 rows)', () => {
  it('records pinned reference engine versions', () => {
    expect(REF.versions.numpy).toMatch(/^2\./);
    expect(REF.versions.scipy).toMatch(/^1\.18/);
    expect(REF.versions.sympy).toMatch(/^1\.14/);
    expect(REF.versions.mpmath).toMatch(/^1\.3/);
  });

  describe('Re-export identity (statistics === functions)', () => {
    it('shares exact object identity for every #1683 public export', () => {
      const symbols = [
        'quantile',
        'prctile',
        'Quartiles',
        'InterquartileRange',
        'percentileofscore',
        'median_abs_deviation',
        'trimmean',
        'boxcox',
        'boxcox_llf',
        'boxcox_normmax',
        'boxcox_normplot',
        'binned_statistic',
        'binned_statistic_2d',
        'binned_statistic_dd',
        'hist',
        'bounds',
        'MinMax',
        'maxWithIndex',
        'minWithIndex',
        'maxk',
        'mink',
        'rms',
        'RootMeanSquare',
        'rmse',
        'mape',
        'Counts',
        'tabulate',
        'crosstab',
        'grpstats',
        'Cumulant',
        'BiweightLocation',
        'BiweightMidvariance',
        'bayes_mvs',
        'AugmentedSymmetricPolynomial',
        'boxplot',
        'boxplotgraph',
        'corrcov',
        'cholcov',
        'nearcorr',
        'robustcov',
        'partialcorr',
        'partialcorri',
        'xcorr',
        'xcov',
        'AbsoluteCorrelation',
        'BlomqvistBeta',
        'mldivide',
        'mrdivide',
        'fit',
        'statsAbs',
        'rvAbs',
        'AlternativeHypothesis',
        'ConfidenceLevel',
        'ConfidenceTransform',
        'BarlowProschanImportance',
        'CentralFeature',
        'SpatialMedian',
        'MeanPointDensity',
        'EmptySpaceF',
        'BesagL',
        'BinnedVariogramList',
        'Dendrogram',
        'ClusterDissimilarityFunction',
        'ClusteringMeasurements',
        'AnomalyDetection',
        'ComponentMeasurements',
        'kde',
        'EventSeries',
        'TimeSeries',
        'TimeSeriesForecast',
        'FindFormula',
        'Interpolation',
        'EditDistance',
        'SequenceCount',
        'Association',
        'ecdf',
        'fitDistribution',
        'partialCorrelation',
      ] as const;

      for (const name of symbols) {
        const sVal = Reflect.get(stats, name);
        const fVal = Reflect.get(funcs, name);
        expect(sVal, `statistics.${name}`).toBeDefined();
        expect(fVal, `functions.${name}`).toBe(sVal);
      }
      expect(rvAbs).toBe(statsAbs);
    });
  });

  describe('Row 3: pchip end-slope fix and Interpolation front door', () => {
    it('matches SciPy PchipInterpolator on repro and non-uniform knots', () => {
      const { repro_xs, repro_ys, repro_eval, repro_vals, repro_derivs } = REF.pchip;
      expect(funcs.pchip(repro_xs, repro_ys, 0.5)).toBeCloseTo(0.75, 12);
      const fn = Interpolation(repro_xs, repro_ys, { method: 'pchip' });
      expect(fn.method).toBe('pchip');
      expect(fn.domain).toEqual([0, 3]);
      expectArrayClose(fn.evaluate(repro_eval), repro_vals, 1e-12);
      for (let i = 0; i < repro_eval.length; i++) {
        expectClose(funcs.pchip(repro_xs, repro_ys, repro_eval[i]), repro_vals[i], 1e-12);
        expectClose(fn.derivative(repro_eval[i]), repro_derivs[i], 1e-12);
      }

      const fn2 = Interpolation(REF.pchip.nonuniform_xs, REF.pchip.nonuniform_ys, {
        method: 'pchip',
      });
      expectArrayClose(fn2.evaluate(REF.pchip.nonuniform_eval), REF.pchip.nonuniform_vals, 1e-12);
    });

    it('supports spline, linear, lagrange, hermite, and pair inputs on Interpolation', () => {
      const lin = Interpolation(
        [
          [0, 0],
          [2, 4],
        ],
        { interpolationOrder: 1 }
      );
      expect(lin.method).toBe('linear');
      expect(lin(1)).toBeCloseTo(2, 12);
      expect(lin.derivative(1)).toBeCloseTo(2, 12);

      const sp = Interpolation([0, 1, 2, 3], [0, 1, 4, 9], { method: 'spline' });
      expect(sp(0)).toBeCloseTo(0, 12);
      expect(sp(2)).toBeCloseTo(4, 12);
      expect(sp.derivative(1)).toBeGreaterThan(0);

      const lag = Interpolation([0, 1, 2, 3], [0, 1, 4, 9], {
        method: 'lagrange',
        interpolationOrder: 2,
      });
      expect(lag(1.5)).toBeCloseTo(2.25, 12);
      expect(lag.derivative(1.5)).toBeCloseTo(3, 5);

      const implicitX = Interpolation([10, 20, 30], { interpolationOrder: 1 });
      expect(implicitX(1.5)).toBeCloseTo(15, 12);
      expect(() => Interpolation([1], [2])).toThrow(RangeError);
      expect(() => Interpolation([1, 1], [2, 3])).toThrow(RangeError);
    });
  });

  describe('Rows 1, 2, 30: corr, cov, corrcoef', () => {
    it('matches NumPy cov across rowvar, bias, ddof, fweights, aweights, and matrix mode', () => {
      const { X, fweights, aweights } = REF.cov;
      // Default rowvar=false preserves existing MathTS layout
      expectMatrixClose(cov(X), REF.cov.rowvar_false, 1e-12);
      expectMatrixClose(cov(X, { rowvar: true }), REF.cov.rowvar_true, 1e-12);
      expectMatrixClose(cov(X, { bias: true }), REF.cov.bias_true, 1e-12);
      expectMatrixClose(cov(X, { ddof: 2 }), REF.cov.ddof_2, 1e-12);
      expectMatrixClose(cov(X, { fweights }), REF.cov.with_fweights, 1e-12);
      expectMatrixClose(cov(X, { aweights }), REF.cov.with_aweights, 1e-12);
      expectMatrixClose(cov(X, { fweights, aweights }), REF.cov.with_both, 1e-12);
      // Two vectors default scalar (backward compat), matrix: true returns 2x2
      expectClose(cov([1, 2, 3, 5], [2, 4, 7, 6]) as number, REF.cov.two_vec_matrix[0][1], 1e-12);
      expectMatrixClose(
        cov([1, 2, 3, 5], [2, 4, 7, 6], { matrix: true }) as number[][],
        REF.cov.two_vec_matrix,
        1e-12
      );
      expect(() => Reflect.apply(cov, undefined, [X, { unknownOpt: true }])).toThrow(TypeError);
    });

    it('matches NumPy corrcoef for two vectors and rowvar=true/false matrices', () => {
      expectMatrixClose(corrcoef([1, 2, 3, 5], [2, 4, 7, 6]), REF.cov.corrcoef_two_vec, 1e-12);
      expectMatrixClose(corrcoef(REF.cov.X), REF.cov.corrcoef_rowvar_false, 1e-12);
      expectMatrixClose(corrcoef(REF.cov.X, { rowvar: true }), REF.cov.corrcoef_rowvar_true, 1e-12);
      expect(corrcoef([1, 2, 3, 4])).toBe(1);
    });

    it('supports MATLAB corr Type dispatcher and matrix-of-columns p-values', () => {
      const X = [
        [1, 2, 10],
        [2, 4, 8],
        [3, 7, 6],
        [4, 8, 5],
        [5, 11, 2],
      ];
      // Backward compat two-vector call
      expectClose(corr([1, 2, 3, 4], [2, 4, 6, 8]) as number, 1, 1e-12);
      const pear = corr(X, { Type: 'Pearson', pValues: true }) as {
        rho: number[][];
        pval: number[][];
      };
      expect(pear.rho.length).toBe(3);
      expectClose(pear.rho[0][0], 1, 1e-12);
      expect(pear.rho[0][1]).toBeGreaterThan(0.98);
      expect(pear.rho[0][2]).toBeLessThan(-0.98);
      expect(pear.pval[0][1]).toBeLessThan(0.01);

      const spear = corr(X, { Type: 'Spearman', pValues: true }) as {
        rho: number[][];
        pval: number[][];
      };
      expectClose(spear.rho[0][1], 1, 1e-12);
      expectClose(spear.rho[0][2], -1, 1e-12);

      const kend = corr(X, { Type: 'Kendall', pValues: true }) as {
        rho: number[][];
        pval: number[][];
      };
      expectClose(kend.rho[0][1], 1, 1e-12);
      expectClose(kend.rho[0][2], -1, 1e-12);
    });
  });

  describe('Rows 4, 5, 14, 15, 16, 50, 56, 65: Quantiles, IQR, MAD, percentileofscore, trimmean', () => {
    it('matches SciPy 1.18.1 / NumPy 2.5.5 across all 17 quantile methods', () => {
      const { data, probs, methods } = REF.quantile;
      for (const [m, expected] of Object.entries(methods)) {
        const actual = quantile(data, probs, { method: m as NumpyQuantileMethod });
        const tol = m === 'harrell-davis' ? 1e-10 : 1e-12;
        expectArrayClose(actual, expected, tol);
      }
      // Also verify quantileSeq supports harrell-davis & round_*
      expectClose(
        quantileSeq(data, 0.5, { method: 'harrell-davis' }) as number,
        methods['harrell-davis'][4],
        1e-10
      );
      expectClose(
        quantileSeq(data, 0.3, { method: 'round_outward' }) as number,
        methods['round_outward'][3],
        1e-12
      );
      // Distribution object support & weights
      expectClose(quantile(normalDist(0, 1), 0.5), 0, 1e-12);
      expect(quantile([1, 2, 3], 0.5, { weights: [1, 10, 1] })).toBe(2);
      expect(() => quantile(data, 1.5)).toThrow(RangeError);
    });

    it('matches SciPy iqr options and rejects unknown option keys', () => {
      const { data } = REF.iqr;
      expectClose(iqr(data), REF.iqr.default, 1e-12);
      expectClose(iqr(data, { rng: [10, 90] }), REF.iqr.rng_10_90, 1e-12);
      expectClose(iqr(data, { scale: 'normal' }), REF.iqr.scale_normal, 1e-11);
      expectClose(iqr(data, { scale: 2.5 }), REF.iqr.scale_2_5, 1e-12);
      expectClose(iqr(data, { interpolation: 'lower' }), REF.iqr.lower, 1e-12);
      expectClose(iqr(data, { method: 'hazen' }), REF.iqr.hazen, 1e-12);
      expectClose(iqr([1, NaN, 3, 4, 10, 11], { nan_policy: 'omit' }), REF.iqr.omit_nan, 1e-12);
      expect(() => Reflect.apply(iqr, undefined, [data, { bogus: 1 }])).toThrow(TypeError);
    });

    it('matches MATLAB prctile and Wolfram Quartiles / InterquartileRange', () => {
      // MATLAB prctile(1:10, 30) = 3.5
      expectClose(prctile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 30), 3.5, 1e-12);
      expectArrayClose(
        prctile([1, NaN, 2, 3, 4, 5, 6, 7, 8, 9, 10], [25, 50, 75]),
        [3.0, 5.5, 8.0],
        1e-12
      );
      expect(() => prctile([1, 2, 3], 101)).toThrow(RangeError);

      // Wolfram default [[0.5, 0], [0, 1]] (Hazen)
      expectArrayClose(Quartiles([1, 2, 3, 4]), [1.5, 2.5, 3.5], 1e-12);
      expectClose(InterquartileRange([1, 2, 3, 4]), 2.0, 1e-12);
      // Wolfram custom [[0, 0], [1, 0]] (R type 1 / inverse empirical CDF)
      expectArrayClose(
        Quartiles(
          [1, 2, 3, 4],
          [
            [0, 0],
            [1, 0],
          ]
        ),
        [1, 2, 3],
        1e-12
      );
      expectClose(
        InterquartileRange(
          [1, 2, 3, 4],
          [
            [0, 0],
            [1, 0],
          ]
        ),
        2,
        1e-12
      );
      // Wolfram R type 7 [[1, -1], [0, 1]]
      expectClose(
        InterquartileRange(
          [1, 2, 3, 4],
          [
            [1, -1],
            [0, 1],
          ]
        ),
        1.5,
        1e-12
      );
      // Distribution support
      const nDist = normalDist(10, 2);
      const qN = Quartiles(nDist);
      expectClose(qN[1], 10, 1e-12);
      expectClose(InterquartileRange(nDist), qN[2] - qN[0], 1e-12);
    });

    it('matches SciPy percentileofscore and median_abs_deviation, and MATLAB mad/trimmean', () => {
      const { data: posD } = REF.percentileofscore;
      for (const kind of ['rank', 'weak', 'strict', 'mean'] as PercentileOfScoreKind[]) {
        expectClose(percentileofscore(posD, 3, kind), REF.percentileofscore.score_3[kind], 1e-12);
        expectClose(
          percentileofscore(posD, 2.5, kind),
          REF.percentileofscore.score_2_5[kind],
          1e-12
        );
        expectClose(percentileofscore(posD, 0, kind), REF.percentileofscore.score_0[kind], 1e-12);
        expectClose(percentileofscore(posD, 6, kind), REF.percentileofscore.score_6[kind], 1e-12);
      }
      expect(Number.isNaN(percentileofscore([], 5))).toBe(true);

      const { data: madD } = REF.mad;
      expectClose(median_abs_deviation(madD), REF.mad.raw, 1e-12);
      expectClose(median_abs_deviation(madD, { scale: 'normal' }), REF.mad.normal, 1e-11);
      expectClose(median_abs_deviation(madD, { scale: 2.0 }), REF.mad.scale_2, 1e-12);
      expectClose(median_abs_deviation(madD, { center: 'mean' }), REF.mad.center_mean, 1e-12);
      expectClose(
        median_abs_deviation([1, NaN, 7, 9, 3], { nan_policy: 'omit' }),
        REF.mad.omit_nan,
        1e-12
      );
      // Existing mad preserves median default, supports { scale: 'normal' } & { center: 'mean' }
      expect(mad([1, 2, 3, 4, 100])).toBe(1);
      expectClose(mad(madD, { scale: 'normal' }) as number, REF.mad.normal, 1e-11);
      expectClose(mad([1, 2, 3, 4, 5], { center: 'mean' }) as number, 1.2, 1e-12);

      // trimmean vs trimmedMean
      expectClose(trimmedMean([1, 2, 3, 4, 100], 0.2), 3, 1e-12);
      expectClose(trimmedMean([1, 2, 3, 4, 100], 40, { percent: true }), 3, 1e-12);
      expectClose(trimmean([1, 2, 3, 4, 100], 40), 3, 1e-12);
      expectClose(trimmean([1, 2, 3, 4, 5, 100], 25, 'weighted'), 39.25 / 4.5, 1e-12);
      expectClose(trimmean([1, NaN, 2, 3, 4, 100], 40), 3, 1e-12);
    });
  });

  describe('Rows 6, 7, 8, 9, 10, 12, 17, 19, 20, 21, 23: Moments, reductions, mode, rankdata, zscore', () => {
    it('matches SciPy skewness, kurtosis, zscore, rankdata and rejects invalid options', () => {
      const { data } = REF.moments;
      expectClose(skewness(data), REF.moments.skew_biased, 1e-12);
      expectClose(skewness(data, { bias: false }), REF.moments.skew_unbiased, 1e-12);
      expectClose(kurtosis(data), REF.moments.kurt_fisher_biased, 1e-12);
      expectClose(kurtosis(data, { fisher: false }), REF.moments.kurt_pearson_biased, 1e-12);
      expectClose(kurtosis(data, { bias: false }), REF.moments.kurt_fisher_unbiased, 1e-12);
      expectClose(
        kurtosis(data, { fisher: false, bias: false }),
        REF.moments.kurt_pearson_unbiased,
        1e-12
      );
      // Non-object second arg must throw TypeError (Row 6 defect fix)
      expect(() => Reflect.apply(kurtosis, undefined, [data, false])).toThrow(TypeError);
      expect(() => Reflect.apply(skewness, undefined, [data, false])).toThrow(TypeError);

      expectArrayClose(zscore(data) as number[], REF.moments.zscore_ddof0, 1e-12);
      expectArrayClose(zscore(data, { ddof: 1 }) as number[], REF.moments.zscore_ddof1, 1e-12);

      for (const m of ['average', 'min', 'max', 'dense', 'ordinal'] as RankDataMethod[]) {
        expectArrayClose(
          rankdata(REF.moments.rank_data, m) as number[],
          REF.moments.rankdata[m],
          1e-12
        );
      }
      const nanInput = REF.moments.rank_nan.map(toNum);
      expectArrayClose(
        rankdata(nanInput, { method: 'average', nan_policy: 'omit' }) as number[],
        REF.moments.rankdata_omit,
        1e-12
      );
      expect(() => rankdata(nanInput, { nan_policy: 'raise' })).toThrow(RangeError);
    });

    it('supports MATLAB omitnan/all/vecdim/weights/index on mean, median, min, max, std, variance, mode', () => {
      expect(mean([1, NaN, 3], 'omitnan')).toBe(2);
      expect(Number.isNaN(mean([1, NaN, 3], 'includenan') as number)).toBe(true);
      expect(
        mean(
          [
            [1, 2],
            [3, 4],
          ],
          'all'
        )
      ).toBe(2.5);
      expect(mean([10, 20, 30], { weights: [1, 2, 1] })).toBe(20);
      expect(median([1, NaN, 3, 5], 'omitnan')).toBe(3);
      expect(
        median(
          [
            [1, 2],
            [3, 4],
          ],
          'all'
        )
      ).toBe(2.5);
      expect(max([1, NaN, 5, 3], 'omitnan')).toBe(5);
      expect(min([1, NaN, 5, 3], 'omitnan')).toBe(1);
      expect(
        max(
          [
            [1, 2],
            [3, 4],
          ],
          'all'
        )
      ).toBe(4);
      expect(
        min(
          [
            [1, 2],
            [3, 4],
          ],
          'all'
        )
      ).toBe(1);
      expect(maxWithIndex([3, 9, 4, 9])).toEqual({ value: 9, index: 1 });
      expect(minWithIndex([3, 1, 4, 1])).toEqual({ value: 1, index: 1 });
      expectClose(variance([1, NaN, 3, 5], 'omitnan') as number, 4, 1e-12);
      expectClose(std([1, NaN, 3, 5], 'omitnan') as number, 2, 1e-12);
      expectClose(
        variance([1, 2, 3], { weights: [1, 2, 1], normalization: 'uncorrected' }) as number,
        0.5,
        1e-12
      );
      // mode keeps mathjs all-modes default, adds MATLAB smallest + frequency/ties info
      expect(mode([1, 2, 2, 3, 3])).toEqual([2, 3]);
      expect(mode([1, 2, 2, 3, 3], { single: true })).toBe(2);
      expect(mode([1, 2, 2, 3, 3], { matlab: true })).toEqual({
        value: 2,
        frequency: 2,
        ties: [2, 3],
      });
    });
  });

  describe('Rows 24, 44, 76, 77: binned_statistic*, histogram, hist', () => {
    it('matches SciPy binned_statistic, binned_statistic_2d, and binned_statistic_dd', () => {
      const { x, y, v, d1, d2, dd } = REF.binned;
      for (const s of [
        'mean',
        'std',
        'median',
        'count',
        'sum',
        'min',
        'max',
      ] as BinnedStatisticKind[]) {
        const r = binned_statistic(x, v, s, 4, [0, 3]);
        expectArrayClose(r.statistic as number[], d1[s as string].statistic, 1e-12);
        expectArrayClose(r.binEdges, d1[s as string].edges, 1e-12);
        expect(r.binNumber).toEqual(d1[s as string].binnumber);
      }

      const r2 = binned_statistic_2d(
        x,
        y,
        v,
        'mean',
        [3, 2],
        [
          [0, 3],
          [0, 3],
        ]
      );
      expectMatrixClose(r2.statistic as number[][], d2.statistic, 1e-12);
      expectArrayClose(r2.xEdges, d2.x_edge, 1e-12);
      expectArrayClose(r2.yEdges, d2.y_edge, 1e-12);
      expect(r2.binNumber).toEqual(d2.binnumber);

      const r2Exp = binned_statistic_2d(x, y, v, {
        statistic: 'sum',
        bins: [3, 2],
        range: [
          [0, 3],
          [0, 3],
        ],
        expandBinnumbers: true,
      });
      expectMatrixClose(r2Exp.statistic as number[][], d2.sum_statistic, 1e-12);
      expect(r2Exp.binNumber).toEqual(d2.expanded_binnumber);

      const rdd = binned_statistic_dd(dd.sample, v, 'mean', [2, 2, 2]);
      expect(rdd.shape).toEqual(dd.shape);
      expectArrayClose(rdd.statistic as number[], dd.statistic, 1e-12);
      expect(rdd.binNumber).toEqual(dd.binnumber);
    });

    it('supports explicit bin-edge vectors on histogram and Mathcad hist', () => {
      const h1 = histogram([1, 2, 2.5, 4, 5], [0, 2, 4, 6]);
      expect(h1.counts).toEqual([1, 2, 2]);
      expect(h1.edges).toEqual([0, 2, 4, 6]);

      const h2 = hist([0, 2, 4, 6], [1, 2, 2.5, 4, 5]);
      expect(h2.counts).toEqual([1, 2, 2]);
      expect(h2.midpoints).toEqual([1, 3, 5]);
      const h3 = hist(3, [1, 2, 3, 4, 5, 6]);
      expect(h3.counts.reduce((a, b) => a + b, 0)).toBe(6);
    });
  });

  describe('Rows 26, 82, 83, 84: Box-Cox family', () => {
    it('matches SciPy boxcox_llf, boxcox_normmax, boxcox, and boxcox_normplot', () => {
      const bc = REF.boxcox;
      expectClose(boxcox_llf(0.0, bc.data), bc.llf_0, 1e-12);
      expectClose(boxcox_llf(0.5, bc.data), bc.llf_0_5, 1e-12);
      expectClose(boxcox_llf(-0.5, bc.data), bc.llf_neg0_5, 1e-12);

      expectClose(boxcox_normmax(bc.data, { method: 'pearsonr' }), bc.normmax_pearsonr, 1e-6, 1e-7);
      expectClose(boxcox_normmax(bc.data, { method: 'mle' }), bc.normmax_mle, 1e-6, 1e-7);
      const [lp, lm] = boxcox_normmax(bc.data, { method: 'all' });
      expectClose(lp, bc.normmax_pearsonr, 1e-6, 1e-7);
      expectClose(lm, bc.normmax_mle, 1e-6, 1e-7);

      expectArrayClose(boxcox(bc.data, 0.5), bc.transformed_0_5, 1e-12);
      expectArrayClose(boxcox(bc.data, 0.0), bc.transformed_0, 1e-12);

      const auto = boxcox(bc.data, { alpha: 0.05 });
      expectClose(auto.lambda, bc.mle_lambda, 1e-6, 1e-7);
      expectArrayClose(auto.transformed, bc.mle_transformed, 1e-5, 1e-6);
      expect(auto.confidenceInterval).toBeDefined();
      expectClose(auto.confidenceInterval![0], bc.mle_ci[0], 1e-5, 1e-6);
      expectClose(auto.confidenceInterval![1], bc.mle_ci[1], 1e-5, 1e-6);

      const np = boxcox_normplot(bc.data, -2, 2, { N: 15 });
      expectArrayClose(np.lmbdas, bc.normplot_lmbdas, 1e-12);
      expectArrayClose(np.ppcc, bc.normplot_ppcc, 1e-10);
      expect(() => boxcox([-1, 2, 3])).toThrow(RangeError);
    });
  });

  describe('Rows 36, 39: ecdf confidence intervals & entropy base/qk', () => {
    it('matches SciPy ecdf linear and log-log confidence intervals', () => {
      const e = ecdf(REF.ecdf.data);
      expectArrayClose(e.cdf.quantiles, REF.ecdf.quantiles, 1e-12);
      expectArrayClose(e.cdf.probabilities, REF.ecdf.probabilities, 1e-12);
      expectArrayClose(e.sf.probabilities, REF.ecdf.sf_probabilities, 1e-12);

      const ciLin = e.cdf.confidenceInterval(0.95, 'linear');
      expectArrayClose(ciLin.low.probabilities, REF.ecdf.ci_linear_low, 1e-10);
      expectArrayClose(ciLin.high.probabilities, REF.ecdf.ci_linear_high, 1e-10);

      const ciLL = e.cdf.confidenceInterval(0.95, 'log-log');
      expectArrayClose(ciLL.low.probabilities, REF.ecdf.ci_loglog_low, 1e-10);
      expectArrayClose(ciLL.high.probabilities, REF.ecdf.ci_loglog_high, 1e-10);
    });

    it('matches SciPy entropy with base/qk/normalize while preserving default', () => {
      // Existing default: log2 unnormalized
      expectClose(entropy([0.5, 0.5]) as number, 1, 1e-12);
      expectClose(entropy([2, 2]) as number, -4, 1e-12);
      // SciPy parity options
      expectClose(
        entropy(REF.entropy.pk, { base: Math.E, normalize: true }) as number,
        REF.entropy.nats,
        1e-12
      );
      expectClose(
        entropy(REF.entropy.pk, { base: 2, normalize: true }) as number,
        REF.entropy.base2,
        1e-12
      );
      expectClose(
        entropy(REF.entropy.pk, { base: 10, normalize: true }) as number,
        REF.entropy.base10,
        1e-12
      );
      expectClose(
        entropy(REF.entropy.pk_unnorm, { base: Math.E, normalize: true }) as number,
        REF.entropy.unnorm_nats,
        1e-12
      );
      expectClose(entropy(REF.entropy.pk, REF.entropy.qk) as number, REF.entropy.kl_nats, 1e-12);
      expectClose(
        entropy(REF.entropy.pk, REF.entropy.qk, 2) as number,
        REF.entropy.kl_base2,
        1e-12
      );
    });
  });

  describe('Rows 11, 13, 22, 28, 31, 53, 54, 55, 59, 66, 68, 81: Correlation/covariance/matrix helpers', () => {
    it('matches NumPy/MATLAB mldivide, mrdivide, xcorr, xcov', () => {
      expectArrayClose(mldivide(REF.div.A_sq, REF.div.b_sq), REF.div.mldivide_sq, 1e-12);
      expectArrayClose(mldivide(REF.div.A_over, REF.div.b_over), REF.div.mldivide_over, 1e-12);
      expectMatrixClose(mrdivide(REF.div.A_mr, REF.div.B_mr), REF.div.mrdivide, 1e-12);

      const xcNone = xcorr(REF.xcorr.x, REF.xcorr.y);
      expect(xcNone.lags).toEqual(REF.xcorr.lags);
      expectArrayClose(xcNone.values, REF.xcorr.none, 1e-12);
      expectArrayClose(xcorr(REF.xcorr.x, REF.xcorr.y, 'biased').values, REF.xcorr.biased, 1e-12);
      expectArrayClose(
        xcorr(REF.xcorr.x, REF.xcorr.y, 'unbiased').values,
        REF.xcorr.unbiased,
        1e-12
      );
      expectArrayClose(xcorr(REF.xcorr.x, REF.xcorr.y, 'coeff').values, REF.xcorr.coeff, 1e-12);
      expectArrayClose(xcov(REF.xcorr.x, REF.xcorr.y).values, REF.xcorr.xcov_none, 1e-12);
      const xcTrunc = xcorr(REF.xcorr.x, 1, 'coeff');
      expect(xcTrunc.lags).toEqual([-1, 0, 1]);
      expectClose(xcTrunc.values[1], 1, 1e-12);
    });

    it('computes corrcov, cholcov, nearcorr, robustcov, partialcorr, partialcorri, AbsoluteCorrelation, BlomqvistBeta', () => {
      const C = [
        [4, 2],
        [2, 9],
      ];
      const cc = corrcov(C);
      expectArrayClose(cc.sigma, [2, 3], 1e-12);
      expectMatrixClose(
        cc.R,
        [
          [1, 1 / 3],
          [1 / 3, 1],
        ],
        1e-12
      );

      // cholcov SPD, PSD (rank 1), indefinite
      const chSpd = cholcov(C);
      expect(chSpd.numNonPositive).toBe(0);
      expect(chSpd.T.length).toBe(2);
      const chPsd = cholcov([
        [1, 2],
        [2, 4],
      ]);
      expect(chPsd.numNonPositive).toBe(0);
      expect(chPsd.T.length).toBe(1);
      // Verify T^T * T === [[1,2],[2,4]]
      expectClose(chPsd.T[0][0] * chPsd.T[0][0], 1, 1e-12);
      expectClose(chPsd.T[0][0] * chPsd.T[0][1], 2, 1e-12);
      expectClose(chPsd.T[0][1] * chPsd.T[0][1], 4, 1e-12);
      const chIndef = cholcov([
        [1, 2],
        [2, 1],
      ]);
      expect(chIndef.numNonPositive).toBe(1);
      expect(chIndef.T).toEqual([]);

      // nearcorr projects non-PSD symmetric matrix to valid PSD correlation matrix
      const nc = nearcorr([
        [1, 0.9, 0.9],
        [0.9, 1, -0.9],
        [0.9, -0.9, 1],
      ]);
      expect(nc[0][0]).toBe(1);
      expect(nc[1][1]).toBe(1);
      expect(nc[2][2]).toBe(1);
      expect(cholcov(nc).numNonPositive).toBe(0);

      // robustcov resists gross outliers
      const cleanPts = [
        [0.1, 0.2],
        [0.5, 0.6],
        [-0.3, -0.2],
        [0.8, 0.7],
        [-0.6, -0.5],
        [0.2, 0.1],
        [-0.1, 0.0],
        [0.4, 0.3],
        [-0.4, -0.3],
        [0.7, 0.8],
        [0.0, 0.1],
        [-0.2, -0.1],
        [0.3, 0.4],
        [-0.5, -0.4],
        [50.0, -50.0],
      ];
      const rcFmcd = robustcov(cleanPts, { method: 'fmcd', seed: 42 });
      expect(rcFmcd.outliers[14]).toBe(true);
      expect(Math.abs(rcFmcd.mean[0])).toBeLessThan(1);
      const rcOgk = robustcov(cleanPts, { method: 'ogk' });
      expect(rcOgk.outliers[14]).toBe(true);

      // partialcorr & partialcorri
      const pc = partialcorr(REF.partialcorr.matrix);
      expectClose(pc.rho[0][1], REF.partialcorr.rho_01_given_23, 1e-11);
      expectClose(pc.pval[0][1], REF.partialcorr.pval_01_given_23, 1e-10);
      const pci = partialcorri(REF.partialcorr.matrix, [0, 1]);
      expectClose(pci.rho[0][1], REF.partialcorr.rho_01_given_23, 1e-11);
      const pcSp = partialcorr(REF.partialcorr.matrix, { Type: 'Spearman' });
      expect(pcSp.rho.length).toBe(4);
      const pcKd = partialcorr(REF.partialcorr.matrix, { Type: 'Kendall' });
      expect(pcKd.rho.length).toBe(4);

      // AbsoluteCorrelation & BlomqvistBeta
      expectClose(
        AbsoluteCorrelation(REF.wolfram_robust.ac_u, REF.wolfram_robust.ac_v),
        REF.wolfram_robust.absolute_correlation,
        1e-12
      );
      expectClose(
        BlomqvistBeta(REF.wolfram_robust.ac_u, REF.wolfram_robust.ac_v),
        REF.wolfram_robust.blomqvist_beta,
        1e-12
      );
    });
  });

  describe('Rows 18, 25, 32, 33, 34, 43, 47, 48, 51, 52, 57, 58, 62, 72, 74, 79, 80, 85, 86', () => {
    it('matches pinned references for bayes_mvs, Cumulant, AugmentedSymmetricPolynomial, Biweight, crosstab, metrics, boxplots', () => {
      // bayes_mvs
      const bm90 = bayes_mvs(REF.bayes_mvs.data, 0.9);
      expectClose(bm90.mean.statistic, REF.bayes_mvs.alpha90.mean.statistic, 1e-12);
      expectArrayClose(bm90.mean.minmax, REF.bayes_mvs.alpha90.mean.minmax, 1e-10);
      expectClose(bm90.var.statistic, REF.bayes_mvs.alpha90.var.statistic, 1e-12);
      expectArrayClose(bm90.var.minmax, REF.bayes_mvs.alpha90.var.minmax, 1e-10);
      expectClose(bm90.std.statistic, REF.bayes_mvs.alpha90.std.statistic, 1e-12);
      expectArrayClose(bm90.std.minmax, REF.bayes_mvs.alpha90.std.minmax, 1e-10);

      // Cumulant & AugmentedSymmetricPolynomial (exact SymPy)
      for (let r = 1; r <= 5; r++) {
        expectClose(Cumulant(REF.symbolic.data, r), REF.symbolic.cumulants_1_to_5[r - 1], 1e-12);
      }
      expect(AugmentedSymmetricPolynomial([2], REF.symbolic.data)).toBe(REF.symbolic.aug_2);
      expect(AugmentedSymmetricPolynomial([1, 1], REF.symbolic.data)).toBe(REF.symbolic.aug_1_1);
      expect(AugmentedSymmetricPolynomial([2, 1], REF.symbolic.data)).toBe(REF.symbolic.aug_2_1);
      expect(AugmentedSymmetricPolynomial([1, 1, 1], REF.symbolic.data)).toBe(
        REF.symbolic.aug_1_1_1
      );
      expect(AugmentedSymmetricPolynomial([3, 1, 1], REF.symbolic.data)).toBe(
        REF.symbolic.aug_3_1_1
      );

      // BiweightLocation & BiweightMidvariance
      expectClose(
        BiweightLocation(REF.wolfram_robust.bw_x),
        REF.wolfram_robust.biweight_location_c6,
        1e-11
      );
      expectClose(
        BiweightMidvariance(REF.wolfram_robust.bw_x),
        REF.wolfram_robust.biweight_midvariance_c9,
        1e-11
      );

      // bounds, MinMax, maxk, mink, rms, RootMeanSquare, rmse, mape
      expect(bounds([3, NaN, 1, 9, 2])).toEqual({ min: 1, max: 9 });
      expect(MinMax([3, 1, 9, 2], 1)).toEqual([0, 10]);
      expect(maxk([3, 9, 1, 7, 9], 3)).toEqual({ values: [9, 9, 7], indices: [1, 4, 3] });
      expect(mink([3, -9, 1, 7, -2], 2, { comparisonMethod: 'abs' })).toEqual({
        values: [1, -2],
        indices: [2, 4],
      });
      expectClose(rms([3e200, 4e200]), Math.sqrt(12.5) * 1e200, 1e-12);
      expectClose(RootMeanSquare([3, 4]), Math.sqrt(12.5), 1e-12);
      expectClose(rmse([2, 4, 6], [1, 4, 5]), Math.sqrt(2 / 3), 1e-12);
      expectClose(mape([110, 180], [100, 200]), 10, 1e-12);

      // Counts, tabulate, crosstab, grpstats
      const cMap = Counts(['b', 'a', 'b', 'c', 'a', 'b']);
      expect(Array.from(cMap.entries())).toEqual([
        ['b', 3],
        ['a', 2],
        ['c', 1],
      ]);
      const tab = tabulate([1, 2, 2, 4], { includeZeroCounts: true });
      expect(tab.length).toBe(4);
      expect(tab[2]).toEqual({ value: 3, count: 0, percent: 0 });
      const ct = crosstab(REF.crosstab.x, REF.crosstab.y);
      expect(ct.table).toEqual(REF.crosstab.table);
      expectClose(ct.chi2, REF.crosstab.chi2, 1e-12);
      expectClose(ct.pValue, REF.crosstab.pValue, 1e-12);
      const gs = grpstats([10, 20, 30, 40], ['a', 'a', 'b', 'b'], ['mean', 'numel', 'min', 'max']);
      expect(gs.groups).toEqual(['a', 'b']);
      expect(gs.stats.mean).toEqual([15, 35]);

      // boxplot & boxplotgraph
      const bp = boxplot([1, 2, 3, 4, 5, 6, 7, 8, 50]);
      expect(bp.outliers).toEqual([50]);
      const bg = boxplotgraph(
        [
          [1, 2, 3, 4, 20],
          [5, 6, 7, 8, 9],
        ],
        {
          labels: ['A', 'B'],
          title: 'Test Boxplot',
        }
      );
      expect(bg.svg).toContain('<svg');
      expect(bg.svg).toContain('Test Boxplot');
      expect(bg.boxes.length).toBe(2);
    });
  });

  describe('Rows 42, 67, 69, 73, 89, 90: fit, statsAbs, descriptors, BarlowProschanImportance', () => {
    it('fits distributions with bounds, folds distributions via statsAbs, and matches SymPy BarlowProschanImportance', () => {
      const fNorm = fit('normal', [2, 4, 4, 4, 5, 5, 7, 9]);
      expectClose(fNorm.params.loc, 5, 1e-12);
      expectClose(fNorm.params.scale, 2, 1e-12);
      const fBounded = fit('normal', [2, 4, 4, 4, 5, 5, 7, 9], { loc: [0, 3], scale: [1, 5] });
      expect(fBounded.params.loc).toBeLessThanOrEqual(3 + 1e-9);

      const fCustom = fit(
        {
          paramNames: ['rate'],
          logPdf: (x, [lam]) =>
            x < 0 || lam <= 0 ? Number.NEGATIVE_INFINITY : Math.log(lam) - lam * x,
          bounds: [[1e-6, 100]],
        },
        [1, 2, 3, 2]
      );
      expectClose(fCustom.params.rate, 0.5, 1e-6);

      // statsAbs against scipy.stats.foldnorm
      const absN = statsAbs(normalDist(REF.statsAbs.mu, REF.statsAbs.sigma));
      expectClose(absN.pdf(1), REF.statsAbs.pdf_1, 1e-12);
      expectClose(absN.pdf(3), REF.statsAbs.pdf_3, 1e-12);
      expectClose(absN.cdf(1), REF.statsAbs.cdf_1, 1e-12);
      expectClose(absN.cdf(3), REF.statsAbs.cdf_3, 1e-12);
      expectClose(absN.quantile(0.5), REF.statsAbs.quantile_0_5, 1e-10);
      expectClose(absN.quantile(0.9), REF.statsAbs.quantile_0_9, 1e-10);
      expectClose(absN.mean, REF.statsAbs.mean, 1e-10);
      expectClose(absN.variance, REF.statsAbs.variance, 1e-10);

      // BarlowProschanImportance against exact SymPy integrals
      const bpRates = REF.barlow_proschan.rates;
      expectArrayClose(
        BarlowProschanImportance('series', bpRates),
        REF.barlow_proschan.series,
        1e-12
      );
      expectArrayClose(
        BarlowProschanImportance('parallel', bpRates),
        REF.barlow_proschan.parallel,
        1e-9
      );
      expectArrayClose(
        BarlowProschanImportance({ type: 'k-out-of-n', k: 2 }, bpRates),
        REF.barlow_proschan.two_of_three,
        1e-9
      );
      const bpGen = BarlowProschanImportance(
        { structure: (s) => s[0] && (s[1] || s[2]) },
        bpRates.map((r) => exponentialDist(r))
      );
      expectClose(
        bpGen.reduce((a, b) => a + b, 0),
        1,
        1e-9
      );

      // AlternativeHypothesis, ConfidenceLevel, ConfidenceTransform
      expect(AlternativeHypothesis('Greater').scipy).toBe('greater');
      expect(AlternativeHypothesis('Less').pValueFromTwoSided(0.04, -1)).toBeCloseTo(0.02, 12);
      const cl = ConfidenceLevel(0.95);
      expectClose(cl.zCritical, 1.959963984540054, 1e-12);
      expect(cl.tCritical(10)).toBeGreaterThan(2.2);
      const ctLogit = ConfidenceTransform('logit');
      expectClose(ctLogit.inverse(ctLogit.forward(0.3)), 0.3, 1e-12);
      const iv = ctLogit.interval(0.5, 0.2);
      expect(iv[0]).toBeGreaterThan(0);
      expect(iv[1]).toBeLessThan(1);
    });
  });

  describe('Rows 27, 29, 35, 38, 45, 49, 61, 70, 75, 78, 87, 88: Spatial, clustering, KDE', () => {
    it('matches SciPy Dendrogram linkage, SpatialMedian, and KDE, and verifies spatial/clustering metrics', () => {
      for (const m of [
        'single',
        'complete',
        'average',
        'ward',
        'weighted',
        'centroid',
        'median',
      ] as LinkageMethod[]) {
        const res = Dendrogram(REF.dendrogram.points, { method: m });
        expectMatrixClose(res.linkage, REF.dendrogram.methods[m], 1e-11);
        expect(res.leavesOrder.length).toBe(REF.dendrogram.points.length);
      }

      const sm = SpatialMedian(REF.spatial_median.points);
      expectArrayClose(sm, REF.spatial_median.median, 1e-7);
      expect(
        CentralFeature([
          [0, 0],
          [1, 1],
          [10, 10],
        ])
      ).toEqual([1, 1]);

      const kdExact = kde(REF.kde.data, {
        kernel: 'normal',
        bandwidth: REF.kde.scott_bandwidth,
        evaluationPoints: REF.kde.grid,
      });
      expectClose(kdExact.bandwidth, REF.kde.scott_bandwidth, 1e-12);
      expectArrayClose(kdExact.density, REF.kde.scott_density, 1e-12);
      const kdScott = kde(REF.kde.data, { kernel: 'normal', bandwidth: 'scott' });
      expectClose(kdScott.bandwidth, 1.059223841048812 * REF.kde.scott_bandwidth, 1e-12);
      const kdPos = kde([0.5, 1.0, 2.0, 3.0], { kernel: 'epanechnikov', support: 'positive' });
      expect(kdPos.evaluate(-1)).toBe(0);
      expect(kdPos.cdf(100)).toBeCloseTo(1, 10);

      // Spatial point statistics
      const sqPts = [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
        [0.5, 0.5],
      ];
      expectClose(MeanPointDensity(sqPts), 5, 1e-12);
      const esf = EmptySpaceF(sqPts, [0, 0.5, 2.0], {
        bounds: [
          [0, 1],
          [0, 1],
        ],
        gridSize: 20,
      });
      expect(esf[0]).toBe(0);
      expect(esf[2]).toBe(1);
      const bl = BesagL(sqPts, [0, 0.8], {
        bounds: [
          [0, 1],
          [0, 1],
        ],
      });
      expect(bl[0]).toBe(0);
      expect(bl[1]).toBeGreaterThan(0);
      const vg = BinnedVariogramList(
        [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
        ],
        [1, 2, 4, 8],
        { bins: 3, maxDistance: 3.1 }
      );
      expect(vg.counts.reduce((a, b) => a + b, 0)).toBe(6);

      // Clustering & AnomalyDetection & ComponentMeasurements
      const diss = ClusterDissimilarityFunction('single');
      expectClose(diss([[0, 0]], [[3, 4]]), 5, 1e-12);
      const cm = ClusteringMeasurements(
        [
          [0, 0],
          [0.1, 0.1],
          [10, 10],
          [10.1, 10.1],
        ],
        [0, 0, 1, 1],
        { referenceLabels: ['a', 'a', 'b', 'b'] }
      );
      expect(cm.silhouette).toBeGreaterThan(0.95);
      expect(cm.adjustedRandIndex).toBeCloseTo(1, 12);
      expect(cm.nmi).toBeCloseTo(1, 12);

      const ad = AnomalyDetection([1, 2, 2, 3, 2, 1, 2, 100]);
      expect(ad.indices).toEqual([7]);
      const comps = ComponentMeasurements([
        [1, 1, 0, 0],
        [1, 1, 0, 0],
        [0, 0, 0, 1],
        [0, 0, 1, 1],
      ]);
      expect(comps.length).toBe(2);
      expect(comps[0].area).toBe(4);
      expect(comps[1].area).toBe(3);
    });
  });

  describe('Rows 37, 40, 41, 60, 63, 64, 71: TimeSeries, EventSeries, Forecast, FindFormula, EditDistance, SequenceCount, Association', () => {
    it('validates EventSeries, TimeSeries, TimeSeriesForecast, FindFormula, EditDistance, SequenceCount, Association', () => {
      const es = EventSeries([
        [0, 10],
        [2, 30],
        [5, 60],
      ]);
      expect(es.at(2)).toBe(30);
      expect(es.at(3)).toBeUndefined();
      expect(es.slice(1, 5).length).toBe(2);

      const ts = TimeSeries([
        [0, 0],
        [2, 4],
        [4, 8],
      ]);
      expectClose(ts.at(1), 2, 1e-12);
      expect(ts.differences().values).toEqual([4, 4]);
      expect(ts.movingAverage(2).values).toEqual([2, 6]);

      const fcLin = TimeSeriesForecast([1, 3, 5, 7, 9, 11], 2, { method: 'linear' });
      expectArrayClose(fcLin.values, [13, 15], 1e-10);
      const fcAr = TimeSeriesForecast(
        [1, 0.5, 0.25, 0.125, 0.0625, 0.03125, 0.015625, 0.0078125],
        2,
        {
          method: 'ar',
          order: 1,
        }
      );
      expect(fcAr.values.length).toBe(2);
      expect(fcAr.upper[0]).toBeGreaterThanOrEqual(fcAr.lower[0]);

      const form = FindFormula([1, 2, 3, 4, 5], [3, 5, 7, 9, 11]) as {
        family: string;
        r2: number;
        evaluate: (x: number) => number;
      };
      expect(form.family).toBe('linear');
      expectClose(form.r2, 1, 1e-12);
      expectClose(form.evaluate(10), 21, 1e-10);

      expect(EditDistance('kitten', 'sitting')).toBe(3);
      expect(EditDistance('ab', 'ba', { damerau: true })).toBe(1);
      expect(EditDistance([1, 2, 3], [1, 4, 3])).toBe(1);

      expect(SequenceCount('aaaa', 'aa')).toBe(2);
      expect(SequenceCount('aaaa', 'aa', { overlaps: true })).toBe(3);
      expect(SequenceCount([1, 2, 1, 2, 1], [1, 2, 1], { overlaps: true })).toBe(2);

      const a = Association({ x: 1, y: 2 }).set('z', 3);
      expect(a.keys()).toEqual(['x', 'y', 'z']);
      expect(a.get('y')).toBe(2);
      expect(a.map((v) => v * 10).values()).toEqual([10, 20, 30]);
      expect(a.merge(Association({ y: 20, w: 4 }), (l, r) => l + r).get('y')).toBe(22);
    });
  });
});
