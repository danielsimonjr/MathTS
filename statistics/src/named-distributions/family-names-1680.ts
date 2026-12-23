import {
  asymmetricLaplaceDist,
  hyperbolicSecantDist,
  johnsonDist,
  jonesFaddySkewTDist,
  moyalDist,
  powerLogNormalDist,
  powerNormalDist,
} from '../families/closed-form-families/bell-shaped-laws.js';
import {
  kumaraswamyDist,
  pertDist,
  powerFunctionDist,
  symmetricBetaDist,
  uniformSumDist,
  wignerSemicircleDist,
  wrappedCauchyDist,
} from '../families/closed-form-families/bounded-laws.js';
import {
  kappa3Dist,
  leftSkewedLevyDist,
  levyDist,
  logGammaDist,
  logLaplaceDist,
  lomaxDist,
  mielkeDist,
  skewCauchyDist,
} from '../families/closed-form-families/heavy-tailed-laws.js';
import {
  inverseChiSquaredDist,
  lindleyDist,
  maxwellDist,
  minStableDist,
  reciprocalInverseGaussianDist,
  reflectedWeibullDist,
  shiftedExponentialDist,
  shiftedGammaDist,
  shiftedGompertzDist,
  shiftedWeibullDist,
} from '../families/closed-form-families/lifetime-laws.js';
import {
  planckDist,
  poissonConsulDist,
  polyaAeppliDist,
  skellamDist,
} from '../families/counting-families/compound-counts.js';
import {
  logSeriesDist,
  waringYuleDist,
  yuleSimonDist,
  zipfDist,
  zipfianDist,
} from '../families/counting-families/power-law-counts.js';
import {
  kolmogorovDist,
  ksOneSidedDist,
  ksTwoSidedDist,
} from '../families/numeric-families/kolmogorov-laws.js';
import { kappa4Dist, tukeyLambdaDist } from '../families/numeric-families/lambda-kappa-laws.js';
import { normalInverseGaussianDist } from '../families/numeric-families/normal-mixture-laws.js';
import {
  landauDist,
  marchenkoPasturDist,
  meixnerDist,
  noncentralBetaDist,
  pearson3Dist,
  relativisticBreitWignerDist,
  voigtDist,
} from '../families/numeric-families/special-function-laws.js';
import { studentizedRangeDist } from '../families/numeric-families/studentized-range.js';
import { tracyWidomDist } from '../families/numeric-families/tracy-widom.js';
import { above0, real, type NamedFamily } from './family-definition.js';

const insideUnit = (v: number): boolean => v > 0 && v < 1;

/** The parameters of a Johnson law, for a spread. */
const first4 = ([a, b, c, d]: readonly number[]): [number, number, number, number] => [a, b, c, d];

/**
 * Families of #1680 and #1681 under the names that `cdf`, `pdf`, `icdf` and `distributionByName`
 * take. The aliases are the SciPy names, and the MATLAB short names of the shifted laws. The
 * parameters are those of the constructor, which are not always those of SciPy (`Levy` has `mu` and
 * `sigma` where SciPy writes `loc` and `scale`).
 *
 * One annotated call builds the record, so a bundle that takes no name drops every constructor.
 */
export const LATER_FAMILIES = /* @__PURE__ */ (() =>
  ({
    asymmetricLaplace: {
      name: 'AsymmetricLaplace',
      aliases: ['laplaceasymmetric'],
      parameters: [above0('kappa', 1), real('loc', 0), above0('scale', 1)],
      make: asymmetricLaplaceDist,
    },
    hyperbolicSecant: {
      name: 'HyperbolicSecant',
      aliases: ['sech', 'hypsecant'],
      parameters: [real('mu', 0), above0('sigma', 1)],
      make: hyperbolicSecantDist,
    },
    inverseChiSquare: {
      name: 'InverseChisquare',
      aliases: ['invchi2'],
      parameters: [above0('nu')],
      make: (nu) => inverseChiSquaredDist(nu),
    },
    irwinHall: {
      name: 'UniformSum',
      aliases: ['irwinhall'],
      parameters: [
        { name: 'n', valid: (v) => Number.isInteger(v) && v >= 1 },
        real('min', 0),
        real('max', 1),
      ],
      jointlyValid: (_n, min, max) => min < max,
      make: uniformSumDist,
    },
    jonesFaddy: {
      name: 'JonesFaddySkewT',
      aliases: ['jfskewt'],
      parameters: [above0('a'), above0('b'), real('loc', 0), above0('scale', 1)],
      make: jonesFaddySkewTDist,
    },
    johnsonBounded: {
      name: 'JohnsonSB',
      parameters: [real('gamma'), above0('delta'), real('mu', 0), above0('sigma', 1)],
      make: (...p) => johnsonDist('SB', ...first4(p)),
    },
    johnsonUnbounded: {
      name: 'JohnsonSU',
      parameters: [real('gamma'), above0('delta'), real('mu', 0), above0('sigma', 1)],
      make: (...p) => johnsonDist('SU', ...first4(p)),
    },
    kappa3: {
      name: 'Kappa3',
      parameters: [above0('a'), above0('scale', 1)],
      make: kappa3Dist,
    },
    kappa4: {
      name: 'Kappa4',
      parameters: [real('h'), real('k'), real('loc', 0), above0('scale', 1)],
      make: kappa4Dist,
    },
    ksOneSided: {
      name: 'KSOneSided',
      aliases: ['ksone'],
      parameters: [{ name: 'n', valid: (v) => Number.isInteger(v) && v >= 1 }],
      make: ksOneSidedDist,
    },
    ksTwoSided: {
      name: 'KSTwoSided',
      aliases: ['kstwo'],
      parameters: [{ name: 'n', valid: (v) => Number.isInteger(v) && v >= 1 }],
      make: ksTwoSidedDist,
    },
    kolmogorov: {
      name: 'Kolmogorov',
      aliases: ['kstwobign'],
      parameters: [],
      make: kolmogorovDist,
    },
    kumaraswamy: {
      name: 'Kumaraswamy',
      parameters: [above0('a'), above0('b')],
      make: kumaraswamyDist,
    },
    landau: {
      name: 'Landau',
      parameters: [real('mu', 0), above0('sigma', 1)],
      make: landauDist,
    },
    levy: {
      name: 'Levy',
      parameters: [real('mu', 0), above0('sigma', 1)],
      make: levyDist,
    },
    leftLevy: {
      name: 'LeftSkewedLevy',
      aliases: ['levyl'],
      parameters: [real('mu', 0), above0('sigma', 1)],
      make: leftSkewedLevyDist,
    },
    lindley: {
      name: 'Lindley',
      parameters: [above0('delta')],
      make: lindleyDist,
    },
    logGamma: {
      name: 'LogGamma',
      parameters: [above0('alpha'), above0('beta'), real('mu', 0)],
      make: logGammaDist,
    },
    logLaplace: {
      name: 'LogLaplace',
      parameters: [above0('c'), above0('scale', 1)],
      make: logLaplaceDist,
    },
    logSeries: {
      name: 'LogSeries',
      aliases: ['logser'],
      parameters: [{ name: 'p', valid: insideUnit }],
      make: (p) => logSeriesDist(p),
    },
    lomax: {
      name: 'Lomax',
      parameters: [above0('c'), above0('scale', 1)],
      make: lomaxDist,
    },
    marchenkoPastur: {
      name: 'MarchenkoPastur',
      parameters: [above0('lambda'), above0('sigma', 1)],
      make: marchenkoPasturDist,
    },
    maxwell: {
      name: 'Maxwell',
      parameters: [above0('sigma', 1)],
      make: maxwellDist,
    },
    meixner: {
      name: 'Meixner',
      parameters: [
        above0('a'),
        { name: 'b', valid: (v) => Math.abs(v) < Math.PI },
        real('m'),
        above0('d'),
      ],
      make: meixnerDist,
    },
    mielke: {
      name: 'Mielke',
      parameters: [above0('k'), above0('s'), above0('scale', 1)],
      make: mielkeDist,
    },
    minStable: {
      name: 'MinStable',
      parameters: [real('xi'), real('mu', 0), above0('sigma', 1)],
      make: minStableDist,
    },
    moyal: {
      name: 'Moyal',
      parameters: [real('mu', 0), above0('sigma', 1)],
      make: moyalDist,
    },
    noncentralBeta: {
      name: 'NoncentralBeta',
      parameters: [
        above0('alpha'),
        above0('beta'),
        { name: 'delta', valid: (v) => v >= 0 && v < Infinity },
      ],
      make: noncentralBetaDist,
    },
    normalInverseGaussian: {
      name: 'NormalInverseGaussian',
      aliases: ['norminvgauss'],
      parameters: [above0('a'), real('b'), real('loc', 0), above0('scale', 1)],
      jointlyValid: (a, b) => Math.abs(b) < a,
      make: normalInverseGaussianDist,
    },
    pearson3: {
      name: 'Pearson3',
      parameters: [real('skew'), real('loc', 0), above0('scale', 1)],
      make: pearson3Dist,
    },
    pert: {
      name: 'PERT',
      parameters: [real('min'), real('mode'), real('max'), above0('lambda', 4)],
      jointlyValid: (min, mode, max) => min < max && min <= mode && mode <= max,
      make: pertDist,
    },
    planck: {
      name: 'Planck',
      parameters: [above0('lambda')],
      make: (lambda) => planckDist(lambda),
    },
    poissonConsul: {
      name: 'PoissonConsul',
      parameters: [above0('mu'), { name: 'lambda', valid: (v) => v >= 0 && v < 1 }],
      make: poissonConsulDist,
    },
    polyaAeppli: {
      name: 'PolyaAeppli',
      parameters: [above0('theta'), { name: 'p', valid: insideUnit }],
      make: polyaAeppliDist,
    },
    powerFunction: {
      name: 'PowerFunction',
      aliases: ['powerlaw'],
      parameters: [above0('a'), real('loc', 0), above0('scale', 1)],
      make: powerFunctionDist,
    },
    powerLognormal: {
      name: 'PowerLognormal',
      aliases: ['powerlognorm'],
      parameters: [above0('c'), above0('s'), real('loc', 0), above0('scale', 1)],
      make: powerLogNormalDist,
    },
    powerNormal: {
      name: 'PowerNormal',
      aliases: ['powernorm'],
      parameters: [above0('c'), real('loc', 0), above0('scale', 1)],
      make: powerNormalDist,
    },
    reciprocalInverseGaussian: {
      name: 'ReciprocalInverseGaussian',
      aliases: ['recipinvgauss'],
      parameters: [above0('mu'), real('loc', 0), above0('scale', 1)],
      make: reciprocalInverseGaussianDist,
    },
    reflectedWeibull: {
      name: 'ReflectedWeibull',
      aliases: ['weibullmax'],
      parameters: [above0('c'), real('loc', 0), above0('scale', 1)],
      make: reflectedWeibullDist,
    },
    relativisticBreitWigner: {
      name: 'RelativisticBreitWigner',
      aliases: ['relbreitwigner'],
      parameters: [above0('rho'), real('loc', 0), above0('scale', 1)],
      make: relativisticBreitWignerDist,
    },
    shiftedExponential: {
      name: 'ShiftedExponential',
      aliases: ['exponential2'],
      parameters: [above0('mu', 1), real('theta', 0)],
      make: shiftedExponentialDist,
    },
    shiftedGamma: {
      name: 'ShiftedGamma',
      aliases: ['gamma3'],
      parameters: [above0('a', 1), above0('b', 1), real('theta', 0)],
      make: shiftedGammaDist,
    },
    shiftedGompertz: {
      name: 'ShiftedGompertz',
      parameters: [above0('lambda'), above0('xi')],
      make: shiftedGompertzDist,
    },
    shiftedWeibull: {
      name: 'ShiftedWeibull',
      aliases: ['weibull3'],
      parameters: [above0('a', 1), above0('b', 1), real('theta', 0)],
      make: shiftedWeibullDist,
    },
    skellam: {
      name: 'Skellam',
      parameters: [above0('mu1'), above0('mu2')],
      make: (mu1, mu2) => skellamDist(mu1, mu2),
    },
    skewCauchy: {
      name: 'SkewCauchy',
      parameters: [
        { name: 'a', valid: (v) => v > -1 && v < 1 },
        real('loc', 0),
        above0('scale', 1),
      ],
      make: skewCauchyDist,
    },
    studentizedRange: {
      name: 'StudentizedRange',
      parameters: [
        { name: 'k', valid: (v) => v > 1 && v < Infinity },
        { name: 'df', valid: (v) => v > 0 },
      ],
      make: studentizedRangeDist,
    },
    symmetricBeta: {
      name: 'SymmetricBeta',
      aliases: ['rdist'],
      parameters: [above0('c')],
      make: symmetricBetaDist,
    },
    tracyWidom: {
      name: 'TracyWidom',
      parameters: [{ name: 'beta', default: 2, valid: (v) => v === 1 || v === 2 || v === 4 }],
      make: tracyWidomDist,
    },
    tukeyLambda: {
      name: 'TukeyLambda',
      parameters: [real('lambda'), real('mu', 0), above0('sigma', 1)],
      make: tukeyLambdaDist,
    },
    voigt: {
      name: 'Voigt',
      parameters: [above0('delta'), above0('sigma')],
      make: voigtDist,
    },
    waringYule: {
      name: 'WaringYule',
      parameters: [above0('alpha'), above0('beta', 1)],
      make: waringYuleDist,
    },
    wignerSemicircle: {
      name: 'WignerSemicircle',
      aliases: ['semicircular'],
      parameters: [above0('radius', 1), real('center', 0)],
      make: wignerSemicircleDist,
    },
    wrappedCauchy: {
      name: 'WrappedCauchy',
      aliases: ['wrapcauchy'],
      parameters: [{ name: 'c', valid: insideUnit }],
      make: (c) => wrappedCauchyDist(c),
    },
    yuleSimon: {
      name: 'YuleSimon',
      parameters: [above0('alpha')],
      make: (alpha) => yuleSimonDist(alpha),
    },
    zipf: {
      name: 'Zipf',
      parameters: [{ name: 'a', valid: (v) => v > 1 && v < Infinity }],
      make: (a) => zipfDist(a),
    },
    zipfian: {
      name: 'Zipfian',
      parameters: [
        { name: 'a', valid: (v) => v >= 0 && v < Infinity },
        { name: 'n', valid: (v) => Number.isInteger(v) && v >= 1 },
      ],
      make: (a, n) => zipfianDist(a, n),
    },
  }) satisfies Record<string, NamedFamily>)();
