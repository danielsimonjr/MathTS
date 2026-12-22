import { type Distribution, type f64 } from '../families/types.js';
import { normalDist } from '../families/normal.js';
import { betaDist } from '../families/beta.js';
import { binomialDist } from '../families/binomial.js';
import { chiSquaredDist } from '../families/chi-squared.js';
import { exponentialDist } from '../families/exponential.js';
import { fDist } from '../families/fisher-f.js';
import { gammaDist } from '../families/gamma.js';
import { logNormalDist } from '../families/log-normal.js';
import { poissonDist } from '../families/poisson.js';
import { tDist } from '../families/student-t.js';
import { uniformDist } from '../families/uniform.js';
import { weibullDist } from '../families/weibull.js';
import { hypergeometricDist, negativeBinomialDist } from '../families/counting.js';
import { paretoDist } from '../families/pareto.js';
import { rayleighDist } from '../families/rayleigh.js';
import { triangularDist } from '../families/triangular.js';
import { discreteUniformDist } from '../families/discrete-uniform.js';
import { gumbelDist } from '../families/gumbel.js';
import { invGaussDist } from '../families/inverse-gaussian.js';
import { isDistribution } from './dispatch.js';

/** Canonical distribution family names supported by parameter validation and fitting helpers. */
export type DistributionFamilyName =
  | 'normal'
  | 'beta'
  | 'binomial'
  | 'chiSquared'
  | 'exponential'
  | 'f'
  | 'gamma'
  | 'logNormal'
  | 'poisson'
  | 't'
  | 'uniform'
  | 'weibull'
  | 'hypergeometric'
  | 'negativeBinomial'
  | 'pareto'
  | 'rayleigh'
  | 'triangular'
  | 'discreteUniform'
  | 'gumbel'
  | 'invGauss';

/** Domain assumption on a single distribution parameter. */
export interface ParameterAssumption {
  /** Parameter name. */
  readonly name: string;
  /** Domain constraint description. */
  readonly domain:
    | 'real'
    | 'positive'
    | 'nonNegativeInteger'
    | 'positiveInteger'
    | 'integer'
    | 'unitClosed'
    | 'unitHalfOpen';
  /** Human-readable inequality or domain statement (Wolfram style). */
  readonly condition: string;
}

/** Full parameter-assumption specification for a distribution family. */
export interface DistributionAssumptions {
  /** Canonical family name. */
  readonly family: DistributionFamilyName;
  /** Per-parameter domain assumptions in positional order. */
  readonly parameters: readonly ParameterAssumption[];
  /** Cross-parameter relational constraints (e.g. `a < b`). */
  readonly constraints: readonly string[];
}

const FAMILY_ALIASES: Record<string, DistributionFamilyName> = {
  normal: 'normal',
  norm: 'normal',
  gaussian: 'normal',
  beta: 'beta',
  binomial: 'binomial',
  binom: 'binomial',
  chisquared: 'chiSquared',
  chi2: 'chiSquared',
  exponential: 'exponential',
  expon: 'exponential',
  f: 'f',
  gamma: 'gamma',
  lognormal: 'logNormal',
  lognorm: 'logNormal',
  poisson: 'poisson',
  t: 't',
  studentt: 't',
  uniform: 'uniform',
  weibull: 'weibull',
  hypergeometric: 'hypergeometric',
  hypergeom: 'hypergeometric',
  negativebinomial: 'negativeBinomial',
  nbinom: 'negativeBinomial',
  pareto: 'pareto',
  rayleigh: 'rayleigh',
  triangular: 'triangular',
  triang: 'triangular',
  discreteuniform: 'discreteUniform',
  randint: 'discreteUniform',
  gumbel: 'gumbel',
  invgauss: 'invGauss',
  wald: 'invGauss',
};

function resolveFamilyName(name: string): DistributionFamilyName {
  if (typeof name !== 'string') {
    throw new TypeError(
      `distributionParameterAssumptions: family must be a string, got ${typeof name}`
    );
  }
  const canonical = FAMILY_ALIASES[name.toLowerCase()];
  if (!canonical) {
    throw new RangeError(`distributionParameterAssumptions: unknown distribution family "${name}"`);
  }
  return canonical;
}

const ASSUMPTIONS_TABLE: Record<DistributionFamilyName, DistributionAssumptions> = {
  normal: {
    family: 'normal',
    parameters: [
      { name: 'mu', domain: 'real', condition: 'mu in R' },
      { name: 'sigma', domain: 'positive', condition: 'sigma > 0' },
    ],
    constraints: [],
  },
  beta: {
    family: 'beta',
    parameters: [
      { name: 'alpha', domain: 'positive', condition: 'alpha > 0' },
      { name: 'beta', domain: 'positive', condition: 'beta > 0' },
    ],
    constraints: [],
  },
  binomial: {
    family: 'binomial',
    parameters: [
      { name: 'n', domain: 'nonNegativeInteger', condition: 'n in Z, n >= 0' },
      { name: 'p', domain: 'unitClosed', condition: '0 <= p <= 1' },
    ],
    constraints: [],
  },
  chiSquared: {
    family: 'chiSquared',
    parameters: [{ name: 'k', domain: 'positive', condition: 'k > 0' }],
    constraints: [],
  },
  exponential: {
    family: 'exponential',
    parameters: [{ name: 'lambda', domain: 'positive', condition: 'lambda > 0' }],
    constraints: [],
  },
  f: {
    family: 'f',
    parameters: [
      { name: 'd1', domain: 'positive', condition: 'd1 > 0' },
      { name: 'd2', domain: 'positive', condition: 'd2 > 0' },
    ],
    constraints: [],
  },
  gamma: {
    family: 'gamma',
    parameters: [
      { name: 'shape', domain: 'positive', condition: 'shape > 0' },
      { name: 'rate', domain: 'positive', condition: 'rate > 0' },
    ],
    constraints: [],
  },
  logNormal: {
    family: 'logNormal',
    parameters: [
      { name: 'mu', domain: 'real', condition: 'mu in R' },
      { name: 'sigma', domain: 'positive', condition: 'sigma > 0' },
    ],
    constraints: [],
  },
  poisson: {
    family: 'poisson',
    parameters: [{ name: 'lambda', domain: 'positive', condition: 'lambda > 0' }],
    constraints: [],
  },
  t: {
    family: 't',
    parameters: [{ name: 'nu', domain: 'positive', condition: 'nu > 0' }],
    constraints: [],
  },
  uniform: {
    family: 'uniform',
    parameters: [
      { name: 'a', domain: 'real', condition: 'a in R' },
      { name: 'b', domain: 'real', condition: 'b in R' },
    ],
    constraints: ['a < b'],
  },
  weibull: {
    family: 'weibull',
    parameters: [
      { name: 'k', domain: 'positive', condition: 'k > 0' },
      { name: 'lambda', domain: 'positive', condition: 'lambda > 0' },
    ],
    constraints: [],
  },
  hypergeometric: {
    family: 'hypergeometric',
    parameters: [
      {
        name: 'population',
        domain: 'nonNegativeInteger',
        condition: 'population in Z, population >= 0',
      },
      {
        name: 'successes',
        domain: 'nonNegativeInteger',
        condition: 'successes in Z, successes >= 0',
      },
      { name: 'draws', domain: 'nonNegativeInteger', condition: 'draws in Z, draws >= 0' },
    ],
    constraints: ['successes <= population', 'draws <= population'],
  },
  negativeBinomial: {
    family: 'negativeBinomial',
    parameters: [
      { name: 'r', domain: 'positiveInteger', condition: 'r in Z, r >= 1' },
      { name: 'p', domain: 'unitHalfOpen', condition: '0 < p <= 1' },
    ],
    constraints: [],
  },
  pareto: {
    family: 'pareto',
    parameters: [
      { name: 'b', domain: 'positive', condition: 'b > 0' },
      { name: 'xm', domain: 'positive', condition: 'xm > 0' },
    ],
    constraints: [],
  },
  rayleigh: {
    family: 'rayleigh',
    parameters: [{ name: 'sigma', domain: 'positive', condition: 'sigma > 0' }],
    constraints: [],
  },
  triangular: {
    family: 'triangular',
    parameters: [
      { name: 'a', domain: 'real', condition: 'a in R' },
      { name: 'c', domain: 'real', condition: 'c in R' },
      { name: 'b', domain: 'real', condition: 'b in R' },
    ],
    constraints: ['a <= c <= b', 'a < b'],
  },
  discreteUniform: {
    family: 'discreteUniform',
    parameters: [
      { name: 'lo', domain: 'integer', condition: 'lo in Z' },
      { name: 'hi', domain: 'integer', condition: 'hi in Z' },
    ],
    constraints: ['lo <= hi'],
  },
  gumbel: {
    family: 'gumbel',
    parameters: [
      { name: 'mu', domain: 'real', condition: 'mu in R' },
      { name: 'beta', domain: 'positive', condition: 'beta > 0' },
    ],
    constraints: [],
  },
  invGauss: {
    family: 'invGauss',
    parameters: [
      { name: 'mu', domain: 'positive', condition: 'mu > 0' },
      { name: 'lambda', domain: 'positive', condition: 'lambda > 0' },
    ],
    constraints: [],
  },
};

/**
 * Return the parameter domain assumptions and relational constraints for a distribution family
 * (Wolfram `DistributionParameterAssumptions`).
 *
 * @param family - Distribution family name (case-insensitive, accepts SciPy aliases)
 * @returns The {@link DistributionAssumptions} specification
 */
export function distributionParameterAssumptions(family: string): DistributionAssumptions {
  const canonical = resolveFamilyName(family);
  return ASSUMPTIONS_TABLE[canonical];
}

function checkDomain(val: unknown, domain: ParameterAssumption['domain']): boolean {
  if (typeof val !== 'number' || !Number.isFinite(val)) return false;
  switch (domain) {
    case 'real':
      return true;
    case 'positive':
      return val > 0;
    case 'nonNegativeInteger':
      return Number.isInteger(val) && val >= 0;
    case 'positiveInteger':
      return Number.isInteger(val) && val >= 1;
    case 'integer':
      return Number.isInteger(val);
    case 'unitClosed':
      return val >= 0 && val <= 1;
    case 'unitHalfOpen':
      return val > 0 && val <= 1;
  }
}

/**
 * Test whether `params` satisfy all parameter domain assumptions of `family`
 * (Wolfram `DistributionParameterQ`). Returns `false` instead of throwing for out-of-domain values.
 *
 * @param family - Distribution family name
 * @param params - Positional parameter array or named parameter record
 * @returns `true` if all parameter domain and cross-parameter constraints hold, else `false`
 */
export function distributionParameterQ(
  family: string,
  params: readonly unknown[] | Record<string, unknown>
): boolean {
  if (typeof family !== 'string') return false;
  const canonical = FAMILY_ALIASES[family.toLowerCase()];
  if (!canonical) return false;
  const spec = ASSUMPTIONS_TABLE[canonical];

  let vals: unknown[];
  if (Array.isArray(params)) {
    if (params.length !== spec.parameters.length) return false;
    vals = params;
  } else if (params !== null && typeof params === 'object') {
    vals = spec.parameters.map((p) => (params as Record<string, unknown>)[p.name]);
  } else {
    return false;
  }

  for (let i = 0; i < spec.parameters.length; i++) {
    if (!checkDomain(vals[i], spec.parameters[i].domain)) return false;
  }

  const nums = vals as number[];
  switch (canonical) {
    case 'uniform':
      return nums[0] < nums[1];
    case 'hypergeometric':
      return nums[1] <= nums[0] && nums[2] <= nums[0];
    case 'triangular':
      return nums[0] <= nums[1] && nums[1] <= nums[2] && nums[0] < nums[2];
    case 'discreteUniform':
      return nums[0] <= nums[1];
    default:
      return true;
  }
}

/** Result returned by {@link fitLocScale}. */
export interface FitLocScaleResult {
  /** Estimated location shift. */
  readonly loc: f64;
  /** Estimated positive scale factor. */
  readonly scale: f64;
}

function instantiateBaseFamily(
  family: DistributionFamilyName,
  shapeParams: readonly f64[]
): Distribution {
  switch (family) {
    case 'normal':
      return normalDist(0, 1);
    case 'exponential':
      return exponentialDist(1);
    case 'uniform':
      return uniformDist(0, 1);
    case 'rayleigh':
      return rayleighDist(1);
    case 'gumbel':
      return gumbelDist(0, 1);
    case 'gamma':
      return gammaDist(shapeParams[0] ?? 1, 1);
    case 'beta':
      return betaDist(shapeParams[0] ?? 1, shapeParams[1] ?? 1);
    case 'weibull':
      return weibullDist(shapeParams[0] ?? 1, 1);
    case 'pareto':
      return paretoDist(shapeParams[0] ?? 3, 1);
    case 't':
      return tDist(shapeParams[0] ?? 5);
    case 'chiSquared':
      return chiSquaredDist(shapeParams[0] ?? 3);
    case 'f':
      return fDist(shapeParams[0] ?? 5, shapeParams[1] ?? 10);
    case 'logNormal':
      return logNormalDist(0, shapeParams[0] ?? 1);
    case 'invGauss':
      return invGaussDist(shapeParams[0] ?? 1, 1);
    case 'triangular':
      return triangularDist(0, shapeParams[0] ?? 0.5, 1);
    case 'binomial':
      return binomialDist(shapeParams[0] ?? 10, shapeParams[1] ?? 0.5);
    case 'poisson':
      return poissonDist(shapeParams[0] ?? 1);
    case 'hypergeometric':
      return hypergeometricDist(shapeParams[0] ?? 20, shapeParams[1] ?? 10, shapeParams[2] ?? 5);
    case 'negativeBinomial':
      return negativeBinomialDist(shapeParams[0] ?? 5, shapeParams[1] ?? 0.5);
    case 'discreteUniform':
      return discreteUniformDist(shapeParams[0] ?? 0, shapeParams[1] ?? 1);
  }
}

/**
 * Estimate `loc` and `scale` parameters for a distribution given sample data using the method of
 * moments (matching `scipy.stats.rv_continuous.fit_loc_scale`).
 *
 * When theoretical mean/variance are infinite or undefined (e.g. `tDist(1)`), falls back to
 * matching the sample median and interquartile range against the base distribution's median and IQR.
 *
 * @param familyOrDist - Base {@link Distribution} object or family name string
 * @param data - Non-empty numeric sample
 * @param shapeParams - Optional shape parameters when passing a family name
 * @returns `{ loc, scale }`
 */
export function fitLocScale(
  familyOrDist: Distribution | string,
  data: ArrayLike<f64>,
  shapeParams: readonly f64[] = []
): FitLocScaleResult {
  if (data === null || data === undefined || (!Array.isArray(data) && !ArrayBuffer.isView(data))) {
    throw new TypeError('fitLocScale: data must be an array or typed array');
  }
  const n = data.length;
  if (n === 0) throw new RangeError('fitLocScale: data must be non-empty');
  const xs = new Float64Array(n);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const v = data[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new RangeError(`fitLocScale: data[${i}] must be a finite number`);
    }
    xs[i] = v;
    sum += v;
  }

  const base = isDistribution(familyOrDist)
    ? familyOrDist
    : instantiateBaseFamily(resolveFamilyName(familyOrDist), shapeParams);

  const sampleMean = sum / n;
  let sq = 0;
  for (let i = 0; i < n; i++) {
    const d = xs[i] - sampleMean;
    sq += d * d;
  }
  const sampleStd = Math.sqrt(sq / n);

  if (Number.isFinite(base.mean) && Number.isFinite(base.std) && base.std > 0) {
    const scale = sampleStd > 0 ? sampleStd / base.std : 1;
    const loc = sampleMean - scale * base.mean;
    return { loc, scale };
  }

  // Heavy-tail fallback: match median and IQR.
  xs.sort();
  const sampleMedian = (n & 1) === 1 ? xs[(n - 1) >> 1] : 0.5 * (xs[(n >> 1) - 1] + xs[n >> 1]);
  const q25 = xs[Math.floor(0.25 * (n - 1))];
  const q75 = xs[Math.floor(0.75 * (n - 1))];
  const sampleIqr = q75 - q25;
  const baseIqr = base.quantile(0.75) - base.quantile(0.25);
  const scale = sampleIqr > 0 && baseIqr > 0 && Number.isFinite(baseIqr) ? sampleIqr / baseIqr : 1;
  const loc = sampleMedian - scale * base.median();
  return { loc, scale };
}
