import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { betaDist } from '../beta.js';
import { fDist } from '../fisher-f.js';
import { gammaDist } from '../gamma.js';
import { normalDist } from '../normal.js';
import { tDist } from '../student-t.js';
import { withLocScale } from '../family-core/distribution-builder.js';
import { inverseGammaDist } from '../parametric-families/lifetime-families.js';
import { tailedFamily, tailsFromLogDensity } from './family-shell.js';
import { logUnimodalIntegral } from './unimodal-integral.js';

/** Type of a member of the Pearson system; 0 is the normal law. */
export type PearsonType = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** A distribution of the Pearson system. */
export interface PearsonDistribution extends Distribution {
  /** Type I to VII, or 0 for the normal law. */
  readonly pearsonType: PearsonType;
  /**
   * `[b0, b1, b2]` of the quadratic in `p'(z)/p(z) = -(b1 + z)/(b0 + b1 z + b2 z^2)` for the
   * standardized variable `z` (infinite for `10 kurt - 12 skew^2 = 18`, the boundary of the
   * bell-shaped laws).
   */
  readonly coefficients: readonly [number, number, number];
}

/** The law of `-X`. */
function reflect(base: Distribution): Distribution {
  const [a, b] = base.support();
  return tailedFamily({
    support: [-b, -a],
    logpdf: (x) => base.logpdf(-x),
    logpdfAtEnd: (x) => base.logpdf(-x),
    logcdf: (x) => base.logsf(-x),
    logsf: (x) => base.logcdf(-x),
    quantile: (p) => -base.isf(p),
    isf: (q) => -base.quantile(q),
    mean: -base.mean,
    variance: base.variance,
    skewness: -base.skewness,
    kurtosis: base.kurtosis,
    mode: -base.mode,
    entropy: () => base.entropy(),
    draw: (rng) => -base.quantile(rng()),
  });
}

/** Type IV: `(1 + u^2)^(-m) exp(-nu atan u)` for `u = (z - location)/scale`. */
function typeFour(m: f64, nu: f64, location: f64, scale: f64, moments: MomentShape): Distribution {
  const kernel = (u: f64): f64 => -m * Math.log1p(u * u) - nu * Math.atan(u);
  const mode = -nu / (2 * m);
  const step = (1 + mode * mode) / Math.sqrt(2 * m);
  const logConstant = logUnimodalIntegral(kernel, -Infinity, Infinity, mode, step);
  const logpdf = (u: f64): f64 => kernel(u) - logConstant;
  const support = [-Infinity, Infinity] as const;
  const tails = tailsFromLogDensity(logpdf, support, mode, step);
  const mean = -location / scale;
  const law = tailedFamily({
    support,
    logpdf,
    ...tails,
    mean,
    variance: 1 / (scale * scale),
    ...moments,
    mode,
    draw: (rng) => {
      // tan(theta) has a log-concave density for m >= 1; theta is bounded, so reject from below
      // the peak of the density of theta on (-pi/2, pi/2).
      const inTheta = (t: f64): f64 => (2 * m - 2) * Math.log(Math.cos(t)) - nu * t;
      const peak = Math.atan(-nu / (2 * m - 2));
      const top = inTheta(peak);
      const spread = 1 / Math.sqrt((2 * m - 2) * (1 + Math.tan(peak) ** 2));
      return Math.tan(sampleLogConcave(inTheta, peak, top, spread, rng));
    },
  });
  return withLocScale(law, location, scale);
}

/**
 * Draw from a log-concave density on `(-pi/2, pi/2)` with the maximum `top` at `peak`: a uniform
 * center and an exponential bound on each side (Devroye 1986, chapter VII).
 */
function sampleLogConcave(
  logf: (t: f64) => f64,
  peak: f64,
  top: f64,
  spread: f64,
  rng: () => number
): f64 {
  const side = (dir: 1 | -1): { width: f64; rate: f64; drop: f64 } => {
    const limit = Math.PI / 2 - dir * peak;
    let width = Math.min(spread, 0.5 * limit);
    // Tangent bound at the point where the density has dropped by about 1.
    for (let i = 0; i < 60 && top - logf(peak + dir * width) > 2; i++) width /= 2;
    const drop = top - logf(peak + dir * width);
    // By concavity the chord slope drop/width is a lower bound of the slope beyond the point.
    return { width, rate: drop / width, drop };
  };
  const right = side(1);
  const left = side(-1);
  const areas = [left, right].map((s) => ({
    flat: s.width,
    tail: s.rate > 0 ? Math.exp(-s.drop) / s.rate : 0,
  }));
  const total = areas[0].flat + areas[0].tail + areas[1].flat + areas[1].tail;
  for (let i = 0; i < 10000; i++) {
    let u = rng() * total;
    const [s, area, dir] =
      u < areas[0].flat + areas[0].tail
        ? ([left, areas[0], -1] as const)
        : ([right, areas[1], 1] as const);
    if (dir === 1) u -= areas[0].flat + areas[0].tail;
    let distance: f64;
    let bound: f64;
    if (u < area.flat) {
      distance = u;
      bound = 0;
    } else {
      const excess = -Math.log(1 - rng()) / s.rate;
      distance = s.width + excess;
      bound = -s.drop - s.rate * excess;
    }
    const t = peak + dir * distance;
    if (Math.abs(t) >= Math.PI / 2) continue;
    if (Math.log(1 - rng()) <= logf(t) - top - bound) return t;
  }
  throw new RangeError('pearsonDist: no draw was accepted; the random source is not uniform');
}

type MomentShape = { skewness: f64; kurtosis: f64 };

/** Relative distance from a type boundary at which the boundary law is used. */
const BOUNDARY = 1e-10;

/** The standardized law with the given non-negative skewness. */
function standardLaw(skew: f64, kurt: f64): { type: PearsonType; law: Distribution } {
  const b1 = skew * skew;
  // Coefficients without the common divisor D = 10 kurt - 12 skew^2 - 18.
  const c0 = 4 * kurt - 3 * b1;
  const c1 = skew * (kurt + 3);
  const c2 = 2 * kurt - 3 * b1 - 6;
  const D = 10 * kurt - 12 * b1 - 18;
  const flat = Math.abs(c2) <= BOUNDARY * c0;

  if (c1 === 0) {
    if (flat) return { type: 0, law: normalDist(0, 1) };
    if (c2 < 0) {
      // Symmetric beta law on (-a, a).
      const a = Math.sqrt(-c0 / c2);
      const shape = 1 - D / (2 * c2);
      return { type: 2, law: withLocScale(betaDist(shape, shape), -a, 2 * a) };
    }
    const nu = D / c2 - 1;
    return { type: 7, law: withLocScale(tDist(nu), 0, Math.sqrt(c0 / (c2 * nu))) };
  }
  if (flat) {
    // Shifted gamma law: b0 + b1 z is gamma with the scale b1^2.
    const [q0, q1] = [c0 / D, c1 / D];
    return { type: 3, law: withLocScale(gammaDist(q0 / (q1 * q1), 1), -q0 / q1, q1) };
  }
  const kappa = (c1 * c1) / (4 * c0 * c2);
  if (Math.abs(kappa - 1) <= BOUNDARY) {
    // Double root: a shifted inverse gamma law.
    const root = -c1 / (2 * c2);
    const scale = -(root * D + c1) / c2;
    return { type: 5, law: withLocScale(inverseGammaDist(D / c2 - 1, 1), root, scale) };
  }
  if (kappa > 0 && kappa < 1) {
    const m = D / (2 * c2);
    const location = -c1 / (2 * c2);
    const scale = Math.sqrt(4 * c0 * c2 - c1 * c1) / (2 * c2);
    const nu = (location * D + c1) / (c2 * scale);
    return {
      type: 4,
      law: typeFour(m, nu, location, scale, { skewness: skew, kurtosis: kurt - 3 }),
    };
  }
  // Two real roots; the second form of each avoids cancellation.
  const q = -0.5 * (c1 + Math.sqrt(c1 * c1 - 4 * c0 * c2));
  const roots = [q / c2, c0 / q].sort((x, y) => x - y);
  const [lo, hi] = roots;
  const width = hi - lo;
  const powerLo = (c1 + lo * D) / (c2 * width);
  const powerHi = -(c1 + hi * D) / (c2 * width);
  if (kappa < 0) {
    return { type: 1, law: withLocScale(betaDist(powerLo + 1, powerHi + 1), lo, width) };
  }
  // Both roots are below the support: (z - hi)/width is beta prime, a scaled F variable.
  const alpha = powerHi + 1;
  const beta = -powerLo - powerHi - 1;
  return {
    type: 6,
    law: withLocScale(fDist(2 * alpha, 2 * beta), hi, (width * alpha) / beta),
  };
}

/**
 * Member of the Pearson system with the given mean, standard deviation, skewness and kurtosis.
 *
 * MATLAB: `pearspdf`, `pearscdf`, `pearsrnd`. The four numbers select the type: 0 normal, I beta,
 * II symmetric beta, III shifted gamma, IV, V shifted inverse gamma, VI F location-scale, and VII
 * Student t location-scale.
 *
 * @param mu - Mean
 * @param sigma - Standard deviation (positive)
 * @param skew - Skewness
 * @param kurt - Kurtosis, 3 for a normal law (not the excess); it must be above `skew^2 + 1`
 * @returns A {@link PearsonDistribution}
 *
 * @example
 * pearsonDist(0, 1, 1, 4).pearsonType // 1
 */
export function pearsonDist(mu: f64, sigma: f64, skew: f64, kurt: f64): PearsonDistribution {
  const fn = 'pearsonDist';
  _noIgnoredOptions(fn, arguments, 4);
  mu = _numberArg(fn, 'mu', mu);
  sigma = _numberArg(fn, 'sigma', sigma);
  skew = _numberArg(fn, 'skew', skew);
  kurt = _numberArg(fn, 'kurt', kurt);
  if (![mu, sigma, skew, kurt].every(Number.isFinite)) {
    throw new RangeError(`${fn}: the parameters must be finite`);
  }
  if (!(sigma > 0)) throw new RangeError(`${fn}: sigma must be positive`);
  if (!(kurt > skew * skew + 1)) {
    throw new RangeError(`${fn}: kurt must be above skew^2 + 1 (it is not the excess kurtosis)`);
  }
  const { type, law } = standardLaw(Math.abs(skew), kurt);
  const signed = skew < 0 ? reflect(law) : law;
  const D = 10 * kurt - 12 * skew * skew - 18;
  return Object.assign({}, withLocScale(signed, mu, sigma), {
    pearsonType: type,
    coefficients: [
      (4 * kurt - 3 * skew * skew) / D,
      (skew * (kurt + 3)) / D,
      (2 * kurt - 3 * skew * skew - 6) / D,
    ] as const,
  });
}
