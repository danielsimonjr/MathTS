/**
 * The functions package publishes the distribution families, copulas and random objects of #1679.
 * Their values are tested in `statistics/tests/stat-1679`; the numbers here are closed forms.
 */
import { describe, it, expect } from 'vitest';
import * as F from '../../src/index.js';
import * as S from '../../../statistics/src/index.js';

describe('exports of #1679', () => {
  const block = [
    'alphaDist anglitDist arcsineDist argusDist barabasiAlbertGraphDist batesDist beckmannDist',
    'benfordDist beniniDist benktanderGibratDist benktanderWeibullDist bernoulliGraphDist',
    'betaNegativeBinomialDist betaPrimeDist binormalDist boltzmannDist borelTannerDist',
    'bradfordDist categoricalDist chiDist circularOrthogonalMatrixDist',
    'circularQuaternionMatrixDist circularRealMatrixDist circularSymplecticMatrixDist',
    'circularUnitaryMatrixDist compoundPoissonDist copulacdf copulaDist copulaparam copulapdf',
    'copularnd copulastat cosineDist coxianDist crystalBallDist dagumDist dataDist davisDist',
    'degreeGraphDist dirichletMultinomialDist discreteLaplaceDist doubleGammaDist',
    'doubleParetoLogNormalDist doubleWeibullDist exGaussianDist expGammaDist',
    'exponentialPowerDist exponentiatedWeibullDist firstPassageTimeDist',
    'fisherHypergeometricDist fisherZDist foldedCauchyDist foldedNormalDist frechetDist',
    'gaussHypergeometricDist gaussianOrthogonalMatrixDist gaussianSymplecticMatrixDist',
    'gaussianUnitaryMatrixDist generalizedExponentialDist generalizedGammaDist',
    'generalizedHalfLogisticDist generalizedHyperbolicDist generalizedInverseGaussianDist',
    'generalizedLogisticDist generalizedNormalDist gibratDist halfCauchyDist',
    'halfGeneralizedNormalDist halfLogisticDist histogramDist hjorthDist hotellingTSquareDist',
    'hoytDist hyperbolicDist hyperexponentialDist jointCategoricalDist smithBainDist',
  ]
    .join(' ')
    .split(' ');

  it('are functions here and in the statistics package', () => {
    expect(block).toHaveLength(77);
    for (const name of block) {
      expect(typeof (F as Record<string, unknown>)[name], name).toBe('function');
      expect(typeof (S as Record<string, unknown>)[name], name).toBe('function');
    }
  });

  it('give the closed forms', () => {
    expect(F.halfLogisticDist().cdf(Math.log(3))).toBeCloseTo(0.5, 14);
    expect(F.dagumDist(2, 3, 1).cdf(1)).toBeCloseTo(0.25, 14);
    expect(F.copulacdf('Clayton', [[0.5, 0.5]], 1)[0]).toBeCloseTo(1 / 3, 14);
    expect(F.compoundPoissonDist(2, F.exponentialDist(1)).cdf(0)).toBeCloseTo(Math.exp(-2), 14);
    expect(F.binormalDist([0, 0], [1, 1], 0.5).cdf([0, 0])).toBeCloseTo(1 / 3, 14);
    expect(
      F.degreeGraphDist([1, 1, 1, 1]).pmf([
        [0, 1],
        [2, 3],
      ])
    ).toBeCloseTo(1 / 3, 14);
    expect(F.cdf('Frechet', 1, 2, 1, 0)).toBeCloseTo(Math.exp(-1), 14);
  });
});
