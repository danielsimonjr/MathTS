import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma, digammaScalar } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { gammaDist } from '../gamma.js';
import { _gammaRandomRng } from '../random.js';
import { logGammaincScalar, logGammaincpScalar } from '../family-core/tail-math.js';
import { tailedFamily } from './family-shell.js';
import { logPoissonMass } from './saddle-point.js';

/** Coefficients of `Gamma(m + 1/2) / (Gamma(m) sqrt(m)) - 1` in powers of `1 / m`. */
const HALF_RATIO = [
  -1 / 8,
  1 / 128,
  5 / 1024,
  -21 / 32768,
  -399 / 262144,
  869 / 4194304,
  39325 / 33554432,
];

/** `Gamma(m + 1/2) / (Gamma(m) sqrt(m)) - 1`, without cancellation for large `m`. */
function halfStepRatioM1(m: f64): f64 {
  if (m < 100) return Math.exp(_lgamma(m + 0.5) - _lgamma(m)) / Math.sqrt(m) - 1;
  let sum = 0;
  for (let i = HALF_RATIO.length - 1; i >= 0; i--) sum = (sum + HALF_RATIO[i]) / m;
  return sum;
}

/** Log density at `z > 0` of the Nakagami law with the shape `m` and `omega = 1`. */
export function logNakagamiDensity(z: f64, m: f64): f64 {
  const y = m * z * z;
  if (y === Infinity) return -Infinity;
  if (y === 0) return Math.LN2 + m * Math.log(m) - _lgamma(m) + (2 * m - 1) * Math.log(z);
  // m z^2 has a gamma law. The saddle-point form has no cancellation for a large m.
  return Math.log((2 * m) / z) + logPoissonMass(y, m);
}

/**
 * Nakagami distribution: the square root of a Gamma variate with shape `m` and mean `omega`.
 *
 * MATLAB: `makedist('Nakagami', mu, omega)`. Wolfram: `NakagamiDistribution[m, omega]`.
 * SciPy: `nakagami(m, scale=sqrt(omega))`. The density is {@link nakagamiPDF}.
 *
 * @param m - Shape (positive)
 * @param omega - Spread `E[X^2]` (positive), default 1
 * @returns Distribution object
 *
 * @example
 * nakagamiDist(1, 2).mean // sqrt(pi / 2)
 */
export function nakagamiDist(m: f64, omega: f64 = 1): Distribution {
  _noIgnoredOptions('nakagamiDist', arguments, 2);
  m = _numberArg('nakagamiDist', 'm', m);
  omega = _numberArg('nakagamiDist', 'omega', omega);
  if (!(m > 0) || !(omega > 0) || m === Infinity || omega === Infinity) {
    throw prefixedDomainError('nakagamiDist', 'm and omega must be finite and positive');
  }
  const gamma = gammaDist(m, 1);
  const lgM = _lgamma(m);
  const logNorm = Math.LN2 + m * Math.log(m) - lgM;
  const d = halfStepRatioM1(m);
  const mean = 1 + d;
  const v = -d * (2 + d);
  const c3 = mean * (0.5 / m - 2 * v);
  const c4 = -1 / m + 4 * v + (2 * v) / m - 3 * v * v;
  return tailedFamily({
    support: [0, Infinity],
    logpdf: (z) => logNakagamiDensity(z, m),
    logpdfAtEnd: () => (m < 0.5 ? Infinity : m === 0.5 ? logNorm : -Infinity),
    logcdf: (z) => logGammaincScalar(m, m * z * z),
    logsf: (z) => logGammaincpScalar(m, m * z * z),
    quantile: (p) => Math.sqrt(gamma.quantile(p) / m),
    isf: (q) => Math.sqrt(gamma.isf(q) / m),
    mean,
    variance: v,
    skewness: c3 / Math.pow(v, 1.5),
    kurtosis: c4 / (v * v) - 3,
    mode: m > 0.5 ? Math.sqrt((2 * m - 1) / (2 * m)) : 0,
    entropy: () => m + lgM - (m - 0.5) * digammaScalar(m) - 0.5 * Math.log(m) - Math.LN2,
    rawMoment: (n) => Math.exp(_lgamma(m + n / 2) - lgM - (n / 2) * Math.log(m)),
    draw: (rng) => Math.sqrt(_gammaRandomRng(m, rng) / m),
  }).withLocScale(0, Math.sqrt(omega));
}
