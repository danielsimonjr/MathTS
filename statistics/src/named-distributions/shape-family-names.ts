import { above0, real, type NamedFamily } from './family-definition.js';
import { logisticDist, logLogisticDist } from '../families/shape-families/logistic.js';
import { laplaceDist } from '../families/shape-families/laplace.js';
import { logUniformDist } from '../families/shape-families/log-uniform.js';
import { nakagamiDist } from '../families/shape-families/nakagami.js';
import {
  noncentralChiSquaredDist,
  noncentralFDist,
  noncentralTDist,
} from '../families/shape-families/noncentral.js';
import { pearsonDist } from '../families/shape-families/pearson.js';
import { riceDist } from '../families/shape-families/rice.js';
import { skewNormalDist } from '../families/shape-families/skew-normal.js';
import { stableDist } from '../families/shape-families/stable.js';
import { tLocationScaleDist } from '../families/shape-families/t-location-scale.js';
import { truncatedNormalDist } from '../families/shape-families/truncated-normal.js';
import { vonMisesDist } from '../families/shape-families/von-mises.js';

const nonNegative = (name: string, value?: number) => ({
  name,
  default: value,
  valid: (v: number): boolean => v >= 0 && v < Infinity,
});
const bound = (name: string, value: number) => ({
  name,
  default: value,
  valid: (v: number): boolean => !Number.isNaN(v),
});

/** The families of `families/shape-families`, with their MATLAB parameters. */
export const SHAPE_FAMILIES = {
  laplace: {
    name: 'Laplace',
    aliases: ['doubleexponential'],
    parameters: [/* @__PURE__ */ real('mu', 0), /* @__PURE__ */ above0('b', 1)],
    make: laplaceDist,
  },
  logistic: {
    name: 'Logistic',
    parameters: [/* @__PURE__ */ real('mu', 0), /* @__PURE__ */ above0('sigma', 1)],
    make: logisticDist,
  },
  logLogistic: {
    name: 'Loglogistic',
    aliases: ['fisk'],
    parameters: [/* @__PURE__ */ real('mu', 0), /* @__PURE__ */ above0('sigma', 1)],
    make: (mu, sigma) => logLogisticDist(1 / sigma, Math.exp(mu)),
  },
  logUniform: {
    name: 'Loguniform',
    aliases: ['reciprocal'],
    parameters: [/* @__PURE__ */ above0('Lower', 1), /* @__PURE__ */ above0('Upper', 4)],
    jointlyValid: (lower, upper) => lower < upper,
    make: logUniformDist,
  },
  nakagami: {
    name: 'Nakagami',
    parameters: [/* @__PURE__ */ above0('mu', 1), /* @__PURE__ */ above0('omega', 1)],
    make: nakagamiDist,
  },
  noncentralChiSquare: {
    name: 'NoncentralChisquare',
    aliases: ['ncx2'],
    parameters: [/* @__PURE__ */ above0('nu'), nonNegative('delta')],
    make: noncentralChiSquaredDist,
  },
  noncentralF: {
    name: 'NoncentralF',
    aliases: ['ncf'],
    parameters: [
      /* @__PURE__ */ above0('nu1'),
      /* @__PURE__ */ above0('nu2'),
      nonNegative('delta'),
    ],
    make: noncentralFDist,
  },
  noncentralT: {
    name: 'NoncentralT',
    aliases: ['nct'],
    parameters: [/* @__PURE__ */ above0('nu'), /* @__PURE__ */ real('delta')],
    make: noncentralTDist,
  },
  pearson: {
    name: 'Pearson',
    parameters: [
      /* @__PURE__ */ real('mu', 0),
      /* @__PURE__ */ above0('sigma', 1),
      /* @__PURE__ */ real('skew', 0),
      /* @__PURE__ */ real('kurt', 3),
    ],
    jointlyValid: (_mu, _sigma, skew, kurt) => kurt > skew * skew + 1,
    make: pearsonDist,
  },
  rician: {
    name: 'Rician',
    aliases: ['rice'],
    parameters: [nonNegative('s', 1), /* @__PURE__ */ above0('sigma', 1)],
    make: riceDist,
  },
  skewNormal: {
    name: 'SkewNormal',
    aliases: ['skewnorm'],
    parameters: [
      /* @__PURE__ */ real('alpha'),
      /* @__PURE__ */ real('loc', 0),
      /* @__PURE__ */ above0('scale', 1),
    ],
    make: skewNormalDist,
  },
  stable: {
    name: 'Stable',
    parameters: [
      { name: 'alpha', default: 2, valid: (v) => v > 0 && v <= 2 },
      { name: 'beta', default: 0, valid: (v) => v >= -1 && v <= 1 },
      /* @__PURE__ */ above0('gam', 1),
      /* @__PURE__ */ real('delta', 0),
    ],
    make: (alpha, beta, gam, delta) => stableDist(alpha, beta, gam, delta),
  },
  tLocationScale: {
    name: 'tLocationScale',
    parameters: [
      /* @__PURE__ */ real('mu', 0),
      /* @__PURE__ */ above0('sigma', 1),
      /* @__PURE__ */ above0('nu', 5),
    ],
    make: tLocationScaleDist,
  },
  truncatedNormal: {
    name: 'TruncatedNormal',
    aliases: ['truncnorm'],
    parameters: [
      bound('a', -Infinity),
      bound('b', Infinity),
      /* @__PURE__ */ real('mu', 0),
      /* @__PURE__ */ above0('sigma', 1),
    ],
    jointlyValid: (a, b) => a < b,
    make: truncatedNormalDist,
  },
  vonMises: {
    name: 'VonMises',
    parameters: [/* @__PURE__ */ real('mu', 0), nonNegative('kappa', 1)],
    make: vonMisesDist,
  },
} satisfies Record<string, NamedFamily>;
