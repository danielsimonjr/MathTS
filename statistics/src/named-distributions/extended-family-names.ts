import { above0, countParameter, real, type NamedFamily } from './family-definition.js';
import {
  alphaDist,
  betaPrimeDist,
  chiDist,
  dagumDist,
  exponentiatedWeibullDist,
  foldedCauchyDist,
  foldedNormalDist,
  frechetDist,
  generalizedGammaDist,
  gibratDist,
  halfCauchyDist,
  halfGeneralizedNormalDist,
  halfLogisticDist,
  smithBainDist,
} from '../families/extended-families/positive-laws.js';
import {
  anglitDist,
  arcsineDist,
  argusDist,
  bradfordDist,
  cosineDist,
  generalizedHalfLogisticDist,
} from '../families/extended-families/bounded-laws.js';
import {
  crystalBallDist,
  doubleGammaDist,
  doubleParetoLogNormalDist,
  doubleWeibullDist,
  exGaussianDist,
  expGammaDist,
  exponentialPowerDist,
  fisherZDist,
  generalizedLogisticDist,
  generalizedNormalDist,
} from '../families/extended-families/real-line-laws.js';
import {
  beniniDist,
  benktanderGibratDist,
  benktanderWeibullDist,
  generalizedExponentialDist,
  hjorthDist,
  hotellingTSquareDist,
} from '../families/extended-families/actuarial-laws.js';
import {
  davisDist,
  generalizedHyperbolicDist,
  generalizedInverseGaussianDist,
  hyperbolicDist,
} from '../families/extended-families/bessel-laws.js';
import { beckmannDist, hoytDist } from '../families/extended-families/radial-laws.js';
import {
  benfordDist,
  betaNegativeBinomialDist,
  boltzmannDist,
  borelTannerDist,
  discreteLaplaceDist,
  fisherHypergeometricDist,
} from '../families/extended-families/integer-laws.js';
import { batesDist } from '../families/extended-families/uniform-means.js';
import { gaussHypergeometricDist } from '../families/extended-families/gauss-hypergeometric.js';

const integer = (name: string, from: number, value?: number) => ({
  name,
  default: value,
  valid: (v: number): boolean => Number.isInteger(v) && v >= from,
});
const nonNegative = (name: string, value?: number) => ({
  name,
  default: value,
  valid: (v: number): boolean => v >= 0 && v < Infinity,
});
const between = (name: string, lo: number, hi: number, value?: number) => ({
  name,
  default: value,
  valid: (v: number): boolean => v > lo && v < hi,
});

/**
 * The families of `families/extended-families` by their Wolfram names, with the SciPy names as
 * aliases where the parameters agree. The parameters are those of the constructor functions.
 */
export const EXTENDED_FAMILIES = /* @__PURE__ */ (() => {
  const locScale = [real('loc', 0), above0('scale', 1)];
  return {
    alpha: { name: 'Alpha', parameters: [above0('a'), ...locScale], make: alphaDist },
    anglit: { name: 'Anglit', parameters: locScale, make: anglitDist },
    arcsine: {
      name: 'ArcSin',
      parameters: [real('a', 0), real('b', 1)],
      jointlyValid: (a, b) => a < b,
      make: arcsineDist,
    },
    argus: { name: 'Argus', parameters: [above0('chi'), ...locScale], make: argusDist },
    bates: {
      name: 'Bates',
      parameters: [integer('n', 1), real('a', 0), real('b', 1)],
      jointlyValid: (_n, a, b) => a < b,
      make: batesDist,
    },
    beckmann: {
      name: 'Beckmann',
      parameters: [
        real('mu1'),
        real('mu2'),
        above0('sigma1'),
        above0('sigma2'),
        between('rho', -1, 1, 0),
      ],
      make: beckmannDist,
    },
    benford: { name: 'Benford', parameters: [integer('base', 3, 10)], make: benfordDist },
    benini: {
      name: 'Benini',
      parameters: [above0('alpha'), above0('beta'), above0('sigma', 1)],
      make: beniniDist,
    },
    benktanderGibrat: {
      name: 'BenktanderGibrat',
      parameters: [above0('a'), above0('b')],
      jointlyValid: (a, b) => b <= (a * (a + 1)) / 2,
      make: benktanderGibratDist,
    },
    benktanderWeibull: {
      name: 'BenktanderWeibull',
      parameters: [above0('a'), { name: 'b', valid: (v: number): boolean => v > 0 && v <= 1 }],
      make: benktanderWeibullDist,
    },
    betaNegativeBinomial: {
      name: 'BetaNegativeBinomial',
      aliases: ['betanbinom'],
      parameters: [above0('n'), above0('alpha'), above0('beta')],
      make: betaNegativeBinomialDist,
    },
    betaPrime: {
      name: 'BetaPrime',
      parameters: [above0('a'), above0('b'), above0('scale', 1), above0('power', 1)],
      make: betaPrimeDist,
    },
    boltzmann: {
      name: 'Boltzmann',
      aliases: ['TruncatedPlanck'],
      parameters: [above0('lambda'), integer('N', 1)],
      make: boltzmannDist,
    },
    borelTanner: {
      name: 'BorelTanner',
      parameters: [between('alpha', 0, 1), integer('n', 1, 1)],
      make: borelTannerDist,
    },
    bradford: { name: 'Bradford', parameters: [above0('c'), ...locScale], make: bradfordDist },
    chi: { name: 'Chi', parameters: [above0('nu'), ...locScale], make: chiDist },
    cosine: { name: 'Cosine', parameters: locScale, make: cosineDist },
    crystalBall: {
      name: 'CrystalBall',
      parameters: [
        above0('beta'),
        { name: 'm', valid: (v: number): boolean => v > 1 && v < Infinity },
        ...locScale,
      ],
      make: crystalBallDist,
    },
    dagum: {
      name: 'Dagum',
      parameters: [above0('p'), above0('a'), above0('b', 1)],
      make: dagumDist,
    },
    davis: {
      name: 'Davis',
      parameters: [
        above0('b'),
        { name: 'n', valid: (v: number): boolean => v > 1 && v < Infinity },
        real('mu', 0),
      ],
      make: davisDist,
    },
    discreteLaplace: {
      name: 'DiscreteLaplace',
      aliases: ['dlaplace'],
      parameters: [above0('a'), { name: 'loc', default: 0, valid: Number.isInteger }],
      make: discreteLaplaceDist,
    },
    doubleGamma: {
      name: 'DoubleGamma',
      aliases: ['dgamma'],
      parameters: [above0('a'), ...locScale],
      make: doubleGammaDist,
    },
    doubleParetoLogNormal: {
      name: 'DoubleParetoLogNormal',
      aliases: ['dpareto_lognorm'],
      parameters: [real('u'), above0('s'), above0('a'), above0('b'), ...locScale],
      make: doubleParetoLogNormalDist,
    },
    doubleWeibull: {
      name: 'DoubleWeibull',
      aliases: ['dweibull'],
      parameters: [above0('c'), ...locScale],
      make: doubleWeibullDist,
    },
    exGaussian: {
      name: 'ExponentiallyModifiedNormal',
      aliases: ['exponnorm', 'ExGaussian'],
      parameters: [above0('K'), ...locScale],
      make: exGaussianDist,
    },
    expGamma: {
      name: 'ExpGamma',
      parameters: [above0('kappa'), above0('theta', 1), real('mu', 0)],
      make: expGammaDist,
    },
    exponentialPower: {
      name: 'ExponentialPower',
      parameters: [above0('kappa'), real('mu', 0), above0('sigma', 1)],
      make: exponentialPowerDist,
    },
    exponentiatedWeibull: {
      name: 'ExponentiatedWeibull',
      aliases: ['exponweib'],
      parameters: [above0('a'), above0('c'), ...locScale],
      make: exponentiatedWeibullDist,
    },
    fisherHypergeometric: {
      name: 'FisherHypergeometric',
      parameters: [
        countParameter('n'),
        countParameter('nSucc'),
        countParameter('nTot'),
        above0('omega'),
      ],
      jointlyValid: (n, good, total) => n <= total && good <= total,
      make: fisherHypergeometricDist,
    },
    fisherZ: { name: 'FisherZ', parameters: [above0('n'), above0('m')], make: fisherZDist },
    foldedCauchy: {
      name: 'FoldedCauchy',
      aliases: ['foldcauchy'],
      parameters: [nonNegative('c'), ...locScale],
      make: foldedCauchyDist,
    },
    foldedNormal: {
      name: 'FoldedNormal',
      aliases: ['foldnorm'],
      parameters: [nonNegative('c'), ...locScale],
      make: foldedNormalDist,
    },
    frechet: {
      name: 'Frechet',
      parameters: [above0('alpha'), above0('beta', 1), real('mu', 0)],
      make: frechetDist,
    },
    gaussHypergeometric: {
      name: 'GaussHypergeometric',
      aliases: ['gausshyper'],
      parameters: [
        above0('a'),
        above0('b'),
        real('c'),
        { name: 'z', valid: (v: number): boolean => v > -1 && v < Infinity },
        ...locScale,
      ],
      make: gaussHypergeometricDist,
    },
    generalizedExponential: {
      name: 'GeneralizedExponential',
      aliases: ['genexpon'],
      parameters: [above0('a'), above0('b'), above0('c'), ...locScale],
      make: generalizedExponentialDist,
    },
    generalizedGamma: {
      name: 'GeneralizedGamma',
      aliases: ['gengamma'],
      parameters: [
        above0('a'),
        { name: 'c', valid: (v: number): boolean => Number.isFinite(v) && v !== 0 },
        ...locScale,
      ],
      make: generalizedGammaDist,
    },
    generalizedHalfLogistic: {
      name: 'GeneralizedHalfLogistic',
      aliases: ['genhalflogistic'],
      parameters: [above0('c'), ...locScale],
      make: generalizedHalfLogisticDist,
    },
    generalizedHyperbolic: {
      name: 'GeneralizedHyperbolic',
      aliases: ['genhyperbolic'],
      parameters: [real('p'), above0('a'), real('b'), ...locScale],
      jointlyValid: (p, a, b) => Math.abs(b) < a || (p < 0 && Math.abs(b) === a),
      make: generalizedHyperbolicDist,
    },
    generalizedInverseGaussian: {
      name: 'GeneralizedInverseGaussian',
      aliases: ['geninvgauss'],
      parameters: [real('p'), above0('b'), ...locScale],
      make: generalizedInverseGaussianDist,
    },
    generalizedLogistic: {
      name: 'GeneralizedLogistic',
      aliases: ['genlogistic'],
      parameters: [above0('c'), ...locScale],
      make: generalizedLogisticDist,
    },
    generalizedNormal: {
      name: 'GeneralizedNormal',
      aliases: ['gennorm'],
      parameters: [above0('beta'), ...locScale],
      make: generalizedNormalDist,
    },
    gibrat: { name: 'Gibrat', parameters: locScale, make: gibratDist },
    halfCauchy: { name: 'HalfCauchy', parameters: locScale, make: halfCauchyDist },
    halfGeneralizedNormal: {
      name: 'HalfGeneralizedNormal',
      aliases: ['halfgennorm'],
      parameters: [above0('beta'), ...locScale],
      make: halfGeneralizedNormalDist,
    },
    halfLogistic: { name: 'HalfLogistic', parameters: locScale, make: halfLogisticDist },
    hjorth: {
      name: 'Hjorth',
      parameters: [above0('m'), above0('s'), nonNegative('f')],
      make: hjorthDist,
    },
    hotellingTSquare: {
      name: 'HotellingTSquare',
      parameters: [above0('p'), above0('m')],
      jointlyValid: (p, m) => m > p - 1,
      make: hotellingTSquareDist,
    },
    hoyt: {
      name: 'Hoyt',
      parameters: [
        { name: 'q', valid: (v: number): boolean => v > 0 && v <= 1 },
        above0('omega', 1),
      ],
      make: hoytDist,
    },
    hyperbolic: {
      name: 'Hyperbolic',
      parameters: [
        above0('alpha'),
        real('beta'),
        above0('delta'),
        real('mu', 0),
        real('lambda', 1),
      ],
      jointlyValid: (alpha, beta) => Math.abs(beta) < alpha,
      make: hyperbolicDist,
    },
    smithBain: {
      name: 'SmithBain',
      aliases: ['exponpow'],
      parameters: [above0('b'), ...locScale],
      make: smithBainDist,
    },
  } satisfies Record<string, NamedFamily>;
})();
