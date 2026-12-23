import { betaDist } from '../families/beta.js';
import { binomialDist } from '../families/binomial.js';
import { chiSquaredDist } from '../families/chi-squared.js';
import { discreteUniformDist } from '../families/discrete-uniform.js';
import { exponentialDist } from '../families/exponential.js';
import { fDist } from '../families/fisher-f.js';
import { gammaDist } from '../families/gamma.js';
import { gumbelDist } from '../families/gumbel.js';
import { hypergeometricDist, negativeBinomialDist } from '../families/counting.js';
import { invGaussDist } from '../families/inverse-gaussian.js';
import { logNormalDist } from '../families/log-normal.js';
import { normalDist } from '../families/normal.js';
import { paretoDist } from '../families/pareto.js';
import { poissonDist } from '../families/poisson.js';
import { rayleighDist } from '../families/rayleigh.js';
import { tDist } from '../families/student-t.js';
import { triangularDist } from '../families/triangular.js';
import { uniformDist } from '../families/uniform.js';
import { weibullDist } from '../families/weibull.js';
import {
  bernoulliDist,
  betaBinomialDist,
  geometricDist,
} from '../families/parametric-families/counting-families.js';
import {
  extremeValueDist,
  generalizedParetoDist,
  gevDist,
} from '../families/parametric-families/extreme-value-families.js';
import {
  birnbaumSaundersDist,
  burrDist,
  erlangDist,
  gompertzMakehamDist,
  inverseGammaDist,
} from '../families/parametric-families/lifetime-families.js';
import { cauchyDist, halfNormalDist } from '../families/parametric-families/symmetric-families.js';
import { samplePoisson } from '../random-generators/samplers-discrete.js';
import { zigguratNormal } from '../random-generators/ziggurat.js';
import {
  above0,
  countParameter,
  probabilityParameter,
  real,
  type NamedFamily,
} from './family-definition.js';

const NON_NEGATIVE = (v: number): boolean => v >= 0 && v < Infinity;

/** The families that have a constructor in this package, with their MATLAB parameters. */
export const MATLAB_FAMILIES = {
  bernoulli: {
    name: 'Bernoulli',
    parameters: [probabilityParameter('p')],
    make: bernoulliDist,
  },
  beta: {
    name: 'Beta',
    parameters: [above0('a'), above0('b')],
    make: betaDist,
  },
  betaBinomial: {
    name: 'BetaBinomial',
    parameters: [countParameter('N'), above0('alpha'), above0('beta')],
    make: betaBinomialDist,
  },
  binomial: {
    name: 'Binomial',
    aliases: ['bino', 'binom'],
    parameters: [countParameter('N'), probabilityParameter('p')],
    make: binomialDist,
  },
  birnbaumSaunders: {
    name: 'BirnbaumSaunders',
    aliases: ['bisa', 'fatiguelife'],
    parameters: [above0('beta'), above0('gamma')],
    make: birnbaumSaundersDist,
  },
  burr: {
    name: 'Burr',
    aliases: ['burr12'],
    parameters: [above0('alpha'), above0('c'), above0('k')],
    make: burrDist,
  },
  cauchy: {
    name: 'Cauchy',
    parameters: [real('x0', 0), above0('gamma', 1)],
    make: cauchyDist,
  },
  chiSquare: {
    name: 'Chisquare',
    aliases: ['chi2', 'chisquared'],
    parameters: [above0('nu')],
    make: chiSquaredDist,
  },
  discreteUniform: {
    name: 'DiscreteUniform',
    aliases: ['unid'],
    parameters: [{ name: 'N', valid: (v) => Number.isInteger(v) && v >= 1 }],
    make: (n) => discreteUniformDist(1, n),
  },
  erlang: {
    name: 'Erlang',
    parameters: [{ name: 'k', valid: (v) => Number.isInteger(v) && v >= 1 }, above0('rate', 1)],
    make: erlangDist,
  },
  exponential: {
    name: 'Exponential',
    aliases: ['exp', 'expon'],
    parameters: [above0('mu', 1)],
    make: (mu) => exponentialDist(1 / mu),
  },
  extremeValue: {
    name: 'ExtremeValue',
    aliases: ['ev', 'gumbel_l'],
    parameters: [real('mu', 0), above0('sigma', 1)],
    make: extremeValueDist,
  },
  f: {
    name: 'F',
    parameters: [above0('nu1'), above0('nu2')],
    make: fDist,
  },
  gamma: {
    name: 'Gamma',
    aliases: ['gam'],
    parameters: [above0('a'), above0('b', 1)],
    make: (a, b) => gammaDist(a, { scale: b }),
  },
  generalizedExtremeValue: {
    name: 'GeneralizedExtremeValue',
    aliases: ['gev'],
    parameters: [real('k', 0), above0('sigma', 1), real('mu', 0)],
    make: (k, sigma, mu) => gevDist(k, mu, sigma),
  },
  generalizedPareto: {
    name: 'GeneralizedPareto',
    aliases: ['gp', 'genpareto'],
    parameters: [real('k', 0), above0('sigma', 1), real('theta', 0)],
    make: (k, sigma, theta) => generalizedParetoDist(k, theta, sigma),
  },
  geometric: {
    name: 'Geometric',
    aliases: ['geo'],
    parameters: [{ name: 'p', valid: (v) => v > 0 && v <= 1 }],
    make: (p) => geometricDist(p, { failures: true }),
  },
  gompertzMakeham: {
    name: 'GompertzMakeham',
    aliases: ['gompertz'],
    parameters: [
      above0('lambda'),
      above0('xi'),
      { name: 'makeham', default: 0, valid: NON_NEGATIVE },
      { name: 'slope', default: 0, valid: NON_NEGATIVE },
    ],
    make: gompertzMakehamDist,
  },
  gumbel: {
    name: 'Gumbel',
    aliases: ['gumbel_r'],
    parameters: [real('mu', 0), above0('beta', 1)],
    make: gumbelDist,
  },
  halfNormal: {
    name: 'HalfNormal',
    aliases: ['hn', 'halfnorm'],
    parameters: [real('mu', 0), above0('sigma', 1)],
    make: (mu, sigma) => halfNormalDist(sigma, mu),
  },
  hypergeometric: {
    name: 'Hypergeometric',
    aliases: ['hyge', 'hypergeom'],
    parameters: [countParameter('M'), countParameter('K'), countParameter('N')],
    jointlyValid: (m, k, n) => m >= 1 && k <= m && n <= m,
    make: hypergeometricDist,
  },
  inverseGamma: {
    name: 'InverseGamma',
    aliases: ['invgamma'],
    parameters: [above0('alpha'), above0('beta', 1)],
    make: inverseGammaDist,
  },
  inverseGaussian: {
    name: 'InverseGaussian',
    aliases: ['invg'],
    parameters: [above0('mu', 1), above0('lambda', 1)],
    make: invGaussDist,
  },
  lognormal: {
    name: 'Lognormal',
    aliases: ['logn', 'lognorm'],
    parameters: [real('mu', 0), above0('sigma', 1)],
    make: logNormalDist,
  },
  negativeBinomial: {
    name: 'NegativeBinomial',
    aliases: ['nbin', 'nbinom'],
    parameters: [
      { name: 'R', valid: (v) => Number.isInteger(v) && v >= 1 },
      { name: 'p', valid: (v) => v > 0 && v <= 1 },
    ],
    make: negativeBinomialDist,
  },
  normal: {
    name: 'Normal',
    aliases: ['norm', 'gaussian'],
    parameters: [real('mu', 0), above0('sigma', 1)],
    make: normalDist,
    draw: (gen, [mu, sigma]) =>
      Number.isFinite(mu) && NON_NEGATIVE(sigma)
        ? mu + sigma * zigguratNormal(gen.bitGenerator)
        : NaN,
  },
  pareto: {
    name: 'Pareto',
    parameters: [above0('shape'), above0('scale', 1)],
    make: paretoDist,
  },
  poisson: {
    name: 'Poisson',
    aliases: ['poiss'],
    parameters: [above0('lambda', 1)],
    make: poissonDist,
    draw: (gen, [lambda]) => (NON_NEGATIVE(lambda) ? samplePoisson(gen.bitGenerator, lambda) : NaN),
  },
  rayleigh: {
    name: 'Rayleigh',
    aliases: ['rayl'],
    parameters: [above0('B', 1)],
    make: rayleighDist,
  },
  studentT: {
    name: 'T',
    aliases: ['studentt'],
    parameters: [above0('nu')],
    make: tDist,
  },
  triangular: {
    name: 'Triangular',
    parameters: [real('a', 0), real('b', 0.5), real('c', 1)],
    jointlyValid: (a, b, c) => a <= b && b <= c && a < c,
    make: triangularDist,
  },
  uniform: {
    name: 'Uniform',
    aliases: ['unif'],
    parameters: [real('lower', 0), real('upper', 1)],
    jointlyValid: (lower, upper) => lower < upper,
    make: uniformDist,
    draw: (gen, [lower, upper]) =>
      Number.isFinite(lower) && Number.isFinite(upper) && lower <= upper
        ? lower + (upper - lower) * gen.random()
        : NaN,
  },
  weibull: {
    name: 'Weibull',
    aliases: ['wbl'],
    parameters: [above0('A', 1), above0('B', 1)],
    make: (a, b) => weibullDist(b, a),
  },
} satisfies Record<string, NamedFamily>;
