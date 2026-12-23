/**
 * The functions package publishes the laws and tests of #1680 and #1681. Their values are tested in
 * `statistics/tests/stat-1680`; the numbers here are closed forms.
 */
import { describe, it, expect } from 'vitest';
import * as F from '../../src/index.js';
import * as S from '../../../statistics/src/index.js';

describe('exports of #1680 and #1681', () => {
  const block = [
    'asymmetricLaplaceDist hyperbolicSecantDist inverseChiSquaredDist inverseWishartDist',
    'johnsonDist jonesFaddySkewTDist kappa3Dist kappa4Dist kDist knntest kolmogorovDist',
    'ksOneSidedDist ksTwoSidedDist kumaraswamyDist landauDist learnDistribution',
    'leftSkewedLevyDist levyDist lindleyDist logGammaDist logLaplaceDist logMultinormalDist',
    'logOfGammaDist logSeriesDist lomaxDist marchenkoPasturDist marginalDist matrixNormalDist',
    'matrixPropertyDist matrixTDist maxwellDist meixnerDist mielkeDist minStableDist mmdtest',
    'moyalDist multivariateHypergeometricDist multivariatePoissonDist',
    'negativeHypergeometricDist negativeMultinomialDist noncentralBetaDist',
    'normalInverseGammaDist normalInverseGaussianDist orderDist orthogonalGroupDist',
    'parameterMixtureDist pascalDist pearsinv pearson3Dist pearsonCoefficientDist pertDist',
    'pgeom planckDist pointCountDist poissonBinomialDist poissonConsulDist polyaAeppliDist',
    'powerFunctionDist powerLogNormalDist powerNormalDist priceGraphDist probabilityDist',
    'productDist qgeom quantityDist randomCorrelationDist randomTableDist rcauchy',
    'reciprocalInverseGaussianDist reflectedWeibullDist relativisticBreitWignerDist rgeom',
    'rjtest rlogis shiftedExponentialDist shiftedGammaDist shiftedGompertzDist',
    'shiftedWeibullDist skellamDist skewCauchyDist spatialGraphDist specialOrthogonalGroupDist',
    'splicedDist standbyDist studentizedRangeDist survivalDist suzukiDist symmetricBetaDist',
    'tracyWidomDist trapezoidalDist truncatedExponentialDist truncatedParetoDist',
    'truncatedWeibullDist tsallisQExponentialDist tsallisQGaussianDist tukeyLambdaDist',
    'uniformDirectionDist uniformGraphDist uniformSumDist unitaryGroupDist varianceGammaDist',
    'voigtDist vonMisesFisherDist wakebyDist walleniusHypergeometricDist waringYuleDist',
    'wattsStrogatzGraphDist wignerSemicircleDist wishartDist wrappedCauchyDist yuleSimonDist',
    'zipfDist zipfianDist',
  ]
    .join(' ')
    .split(' ');

  it('are functions here and in the statistics package', () => {
    expect(block).toHaveLength(113);
    for (const name of block) {
      expect(typeof Reflect.get(F, name), name).toBe('function');
      expect(typeof Reflect.get(S, name), name).toBe('function');
    }
  });

  it('are known by name', () => {
    // Levy: F(x) = erfc(sqrt(sigma / (2 x))), with the median 1 / (2 erfcinv(1/2)^2).
    expect(F.icdf('Levy', 0.5, 0, 1)).toBeCloseTo(2.198109338317732, 12);
    expect(F.cdf('Lomax', [0, 1], 2)).toEqual([0, 0.75]);
    expect(F.pdf('Zipfian', 1, 1, 2)).toBeCloseTo(2 / 3, 14);
  });

  it('compute', () => {
    expect(F.maxwellDist(1).mean).toBeCloseTo(2 * Math.sqrt(2 / Math.PI), 14);
    expect(F.pgeom(2, 0.5)).toBe(0.875);
    expect(F.uniformGraphDist(3, 1).pmf([[0, 2]])).toBeCloseTo(1 / 3, 14);
    expect(F.rgeom(3, 1, { seed: 1 })).toEqual([0, 0, 0]);
  });
});
