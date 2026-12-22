/**
 * Functions-surface parity & re-export identity tests for GitHub issue #1684 (`STAT-4-p2`).
 *
 * Verifies that all 90 rows (92 runtime symbols including `rvExp`/`rvLog` aliases)
 * are exported from `@danielsimonjr/mathts-functions` with `===` reference identity
 * to `@danielsimonjr/mathts-statistics`, and that arithmetic `exp` and `log` preserve
 * their exact pre-existing contracts.
 */
import { describe, it, expect } from 'vitest';
import * as F from '../../src/index.js';
import * as S from '@danielsimonjr/mathts-statistics';

const EXPECTED_SYMBOLS = [
  // descriptive-p2-moments (17)
  'ContraharmonicMean',
  'cumfreq',
  'expectile',
  'FactorialMoment',
  'kstat',
  'kstatvar',
  'lmoment',
  'MomentEvaluate',
  'obrientransform',
  'PowerSymmetricPolynomial',
  'QnDispersion',
  'QuartileDeviation',
  'QuartileSkewness',
  'relfreq',
  'scoreatpercentile',
  'sigmaclip',
  'SnDispersion',
  // descriptive-p2-association (13)
  'contingtbl',
  'GoodmanKruskalGamma',
  'HoeffdingD',
  'kendltau',
  'kendltau2',
  'kendtau',
  'kendtau2',
  'pareto',
  'PillaiTrace',
  'ppcc_max',
  'ppcc_plot',
  'probplot',
  'qqplot',
  // descriptive-p2-distributions (19 incl. rvExp/rvLog aliases)
  'CriticalityFailureImportance',
  'CriticalitySuccessImportance',
  'differential_entropy',
  'directional_stats',
  'estimated_cdf',
  'statsExp',
  'rvExp',
  'FussellVeselyImportance',
  'ImprovementImportance',
  'statsLog',
  'rvLog',
  'logrank',
  'make_distribution',
  'mvsdist',
  'order_statistic',
  'RiskAchievementImportance',
  'RiskReductionImportance',
  'sobol_indices',
  'StructuralImportance',
  // descriptive-p2-smoothing (12)
  'DesignMatrix',
  'HistogramPointDensity',
  'ksmooth',
  'MeanShift',
  'NearestNeighborG',
  'PairCorrelationG',
  'predict',
  'SmoothPointDensity',
  'SpatialEstimate',
  'SpatialEstimatorFunction',
  'SpatialJ',
  'supsmooth',
  // descriptive-p2-wolfram-utils (18)
  'CoordinateBoundingBox',
  'CoordinateBounds',
  'CountDistinct',
  'CountDistinctBy',
  'FindKClique',
  'GrowCutComponents',
  'LongestCommonSubsequence',
  'MaximalBy',
  'MinimalBy',
  'OrderingBy',
  'RegularExpression',
  'SemanticImport',
  'SequenceCases',
  'SequencePosition',
  'ServiceExecute',
  'SmithWatermanSimilarity',
  'SortBy',
  'TakeLargest',
  // descriptive-p2-descriptors (13)
  'CriterionFunction',
  'DispersionEstimatorFunction',
  'DistanceFunction',
  'FitDegree',
  'LinearOffsetFunction',
  'LinkFunction',
  'Listable',
  'NominalVariables',
  'PerformanceGoal',
  'SignificanceLevel',
  'SpatialNoiseLevel',
  'SpatialTrendFunction',
  'StrataVariables',
] as const;

describe('#1684 functions surface — re-export identity and end-to-end smoke checks', () => {
  it('exports all 92 runtime symbols with strict === identity to @danielsimonjr/mathts-statistics', () => {
    expect(EXPECTED_SYMBOLS.length).toBe(92);
    const fnRec: Record<string, unknown> = F;
    const stRec: Record<string, unknown> = S;
    for (const name of EXPECTED_SYMBOLS) {
      expect(typeof fnRec[name]).toBe('function');
      expect(fnRec[name]).toBe(stRec[name]);
    }
  });

  it('preserves arithmetic exp and log contracts alongside statsExp and statsLog', () => {
    expect(F.exp(0)).toBe(1);
    expect(F.log(Math.E)).toBeCloseTo(1, 12);
    const expNorm = F.statsExp(S.normalDist(0, 1));
    expect(expNorm.cdf(1)).toBeCloseTo(0.5, 12);
    const logExp = F.statsLog(expNorm);
    expect(logExp.cdf(0)).toBeCloseTo(0.5, 12);
  });

  it('executes core SciPy, Mathcad, and Wolfram entry points through functions barrel', () => {
    const sample = [1.5, 2.3, 4.1, 3.7, 5.2, 6.8, 2.9, 4.5, 7.1, 3.3];
    expect(F.kstat(sample, 1)).toBeCloseTo(4.14, 12);
    expect(F.expectile(sample, 0.5)).toBeCloseTo(4.14, 11);
    expect(F.lmoment(sample, 1)).toBeCloseTo(4.14, 12);
    expect(F.differential_entropy(sample)).toBeGreaterThan(0);
    expect(F.kendtau([1, 2, 2, 4], [1, 3, 2, 4])).toBeCloseTo(5 / Math.sqrt(30), 12);
    expect(F.kendtau([1, 2, 2, 4], [1, 3, 2, 4], { variant: 'a' })).toBeCloseTo(5 / 6, 12);
    expect(F.GoodmanKruskalGamma([1, 2, 2, 4], [1, 3, 2, 4])).toBe(1);
    expect(F.CountDistinct([1, 1, 2, 3, 2])).toBe(3);
    expect(F.TakeLargest([4, 1, 9, 2], 2)).toEqual([9, 4]);
    expect(F.StructuralImportance('series', 3)).toEqual([0.25, 0.25, 0.25]);
    expect(F.SignificanceLevel(0.05).reject(0.01)).toBe(true);
  });
});
