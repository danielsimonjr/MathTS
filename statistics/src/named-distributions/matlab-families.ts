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
    parameters: [/* @__PURE__ */ probabilityParameter('p')],
    make: bernoulliDist,
  },
  beta: {
    name: 'Beta',
    parameters: [/* @__PURE__ */ above0('a'), /* @__PURE__ */ above0('b')],
    make: betaDist,
  },
  betaBinomial: {
    name: 'BetaBinomial',
    parameters: [
      /* @__PURE__ */ countParameter('N'),
      /* @__PURE__ */ above0('alpha'),
      /* @__PURE__ */ above0('beta'),
    ],
    make: betaBinomialDist,
  },
  binomial: {
    name: 'Binomial',
    aliases: ['bino', 'binom'],
    parameters: [/* @__PURE__ */ countParameter('N'), /* @__PURE__ */ probabilityParameter('p')],
    make: binomialDist,
  },
  birnbaumSaunders: {
    name: 'BirnbaumSaunders',
    aliases: ['bisa', 'fatiguelife'],
    parameters: [/* @__PURE__ */ above0('beta'), /* @__PURE__ */ above0('gamma')],
    make: birnbaumSaundersDist,
  },
  burr: {
    name: 'Burr',
    aliases: ['burr12'],
    parameters: [
      /* @__PURE__ */ above0('alpha'),
      /* @__PURE__ */ above0('c'),
      /* @__PURE__ */ above0('k'),
    ],
    make: burrDist,
  },
  cauchy: {
    name: 'Cauchy',
    parameters: [/* @__PURE__ */ real('x0', 0), /* @__PURE__ */ above0('gamma', 1)],
    make: cauchyDist,
  },
  chiSquare: {
    name: 'Chisquare',
    aliases: ['chi2', 'chisquared'],
    parameters: [/* @__PURE__ */ above0('nu')],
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
    parameters: [
      { name: 'k', valid: (v) => Number.isInteger(v) && v >= 1 },
      /* @__PURE__ */ above0('rate', 1),
    ],
    make: erlangDist,
  },
  exponential: {
    name: 'Exponential',
    aliases: ['exp', 'expon'],
    parameters: [/* @__PURE__ */ above0('mu', 1)],
    make: (mu) => exponentialDist(1 / mu),
  },
  extremeValue: {
    name: 'ExtremeValue',
    aliases: ['ev', 'gumbel_l'],
    parameters: [/* @__PURE__ */ real('mu', 0), /* @__PURE__ */ above0('sigma', 1)],
    make: extremeValueDist,
  },
  f: {
    name: 'F',
    parameters: [/* @__PURE__ */ above0('nu1'), /* @__PURE__ */ above0('nu2')],
    make: fDist,
  },
  gamma: {
    name: 'Gamma',
    aliases: ['gam'],
    parameters: [/* @__PURE__ */ above0('a'), /* @__PURE__ */ above0('b', 1)],
    make: (a, b) => gammaDist(a, { scale: b }),
  },
  generalizedExtremeValue: {
    name: 'GeneralizedExtremeValue',
    aliases: ['gev'],
    parameters: [
      /* @__PURE__ */ real('k', 0),
      /* @__PURE__ */ above0('sigma', 1),
      /* @__PURE__ */ real('mu', 0),
    ],
    make: (k, sigma, mu) => gevDist(k, mu, sigma),
  },
  generalizedPareto: {
    name: 'GeneralizedPareto',
    aliases: ['gp', 'genpareto'],
    parameters: [
      /* @__PURE__ */ real('k', 0),
      /* @__PURE__ */ above0('sigma', 1),
      /* @__PURE__ */ real('theta', 0),
    ],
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
      /* @__PURE__ */ above0('lambda'),
      /* @__PURE__ */ above0('xi'),
      { name: 'makeham', default: 0, valid: NON_NEGATIVE },
      { name: 'slope', default: 0, valid: NON_NEGATIVE },
    ],
    make: gompertzMakehamDist,
  },
  gumbel: {
    name: 'Gumbel',
    aliases: ['gumbel_r'],
    parameters: [/* @__PURE__ */ real('mu', 0), /* @__PURE__ */ above0('beta', 1)],
    make: gumbelDist,
  },
  halfNormal: {
    name: 'HalfNormal',
    aliases: ['hn', 'halfnorm'],
    parameters: [/* @__PURE__ */ real('mu', 0), /* @__PURE__ */ above0('sigma', 1)],
    make: (mu, sigma) => halfNormalDist(sigma, mu),
  },
  hypergeometric: {
    name: 'Hypergeometric',
    aliases: ['hyge', 'hypergeom'],
    parameters: [
      /* @__PURE__ */ countParameter('M'),
      /* @__PURE__ */ countParameter('K'),
      /* @__PURE__ */ countParameter('N'),
    ],
    jointlyValid: (m, k, n) => m >= 1 && k <= m && n <= m,
    make: hypergeometricDist,
  },
  inverseGamma: {
    name: 'InverseGamma',
    aliases: ['invgamma'],
    parameters: [/* @__PURE__ */ above0('alpha'), /* @__PURE__ */ above0('beta', 1)],
    make: inverseGammaDist,
  },
  inverseGaussian: {
    name: 'InverseGaussian',
    aliases: ['invg'],
    parameters: [/* @__PURE__ */ above0('mu', 1), /* @__PURE__ */ above0('lambda', 1)],
    make: invGaussDist,
  },
  lognormal: {
    name: 'Lognormal',
    aliases: ['logn', 'lognorm'],
    parameters: [/* @__PURE__ */ real('mu', 0), /* @__PURE__ */ above0('sigma', 1)],
    make: logNormalDist,
  },
  negativeBinomial: {
    name: 'NegativeBinomial',
    aliases: ['nbin', 'nbinom'],
    parameters: [
      { name: 'R', valid: (v) => v > 0 && v < Infinity },
      { name: 'p', valid: (v) => v > 0 && v <= 1 },
    ],
    make: negativeBinomialDist,
  },
  normal: {
    name: 'Normal',
    aliases: ['norm', 'gaussian'],
    parameters: [/* @__PURE__ */ real('mu', 0), /* @__PURE__ */ above0('sigma', 1)],
    make: normalDist,
    draw: (gen, [mu, sigma]) =>
      Number.isFinite(mu) && NON_NEGATIVE(sigma)
        ? mu + sigma * zigguratNormal(gen.bitGenerator)
        : NaN,
  },
  pareto: {
    name: 'Pareto',
    parameters: [/* @__PURE__ */ above0('shape'), /* @__PURE__ */ above0('scale', 1)],
    make: paretoDist,
  },
  poisson: {
    name: 'Poisson',
    aliases: ['poiss'],
    parameters: [/* @__PURE__ */ above0('lambda', 1)],
    make: poissonDist,
    draw: (gen, [lambda]) => (NON_NEGATIVE(lambda) ? samplePoisson(gen.bitGenerator, lambda) : NaN),
  },
  rayleigh: {
    name: 'Rayleigh',
    aliases: ['rayl'],
    parameters: [/* @__PURE__ */ above0('B', 1)],
    make: rayleighDist,
  },
  studentT: {
    name: 'T',
    aliases: ['studentt'],
    parameters: [/* @__PURE__ */ above0('nu')],
    make: tDist,
  },
  triangular: {
    name: 'Triangular',
    parameters: [
      /* @__PURE__ */ real('a', 0),
      /* @__PURE__ */ real('b', 0.5),
      /* @__PURE__ */ real('c', 1),
    ],
    jointlyValid: (a, b, c) => a <= b && b <= c && a < c,
    make: triangularDist,
  },
  uniform: {
    name: 'Uniform',
    aliases: ['unif'],
    parameters: [/* @__PURE__ */ real('lower', 0), /* @__PURE__ */ real('upper', 1)],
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
    parameters: [/* @__PURE__ */ above0('A', 1), /* @__PURE__ */ above0('B', 1)],
    make: (a, b) => weibullDist(b, a),
  },
} satisfies Record<string, NamedFamily>;
