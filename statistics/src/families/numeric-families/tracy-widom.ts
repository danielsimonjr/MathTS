import { airyAiPrimeScalar, airyAiScalar } from '@danielsimonjr/mathts-core/special';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { defineContinuousFamily, numericMode } from '../parametric-families/family-helper.js';
import { solveLogTail } from '../shape-families/unimodal-integral.js';
import { tabulatedSampler } from './tabulated-sampler.js';

/** Nodes and weights of the Gauss-Legendre rule on `[0, 1]`. */
function unitGaussLegendre(n: number): { x: Float64Array; w: Float64Array } {
  const x = new Float64Array(n);
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let t = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let slope = 1;
    for (let iter = 0; iter < 20; iter++) {
      let [p0, p1] = [1, t];
      for (let k = 2; k <= n; k++) [p0, p1] = [p1, ((2 * k - 1) * t * p1 - (k - 1) * p0) / k];
      slope = (n * (t * p1 - p0)) / (t * t - 1);
      const dt = p1 / slope;
      t -= dt;
      if (Math.abs(dt) < 1e-15) break;
    }
    x[i] = (1 - t) / 2;
    w[i] = 1 / ((1 - t * t) * slope * slope);
  }
  return { x, w };
}

let rule: ReturnType<typeof unitGaussLegendre> | undefined;
const NODES = 56;

/** `ln det(I + sign B)` and its derivative in `s`, for the Airy operator `B(x, y) = Ai(x + y + s)`. */
interface LogDet {
  value: f64;
  slope: f64;
}

/**
 * `ln det(I + sign B)` with the diagonal kept as `1 + e`, so that a determinant near 1 keeps the
 * relative accuracy of its distance to 1. The derivative is `tr((I + sign B)^-1 sign B')`.
 */
function logDeterminant(b: Float64Array, db: Float64Array, sign: number, n: number): LogDet {
  const e = b.map((v) => sign * v);
  const d = db.map((v) => sign * v);
  let value = 0;
  for (let k = 0; k < n; k++) {
    const pivot = 1 + e[k * n + k];
    value += pivot > 0 ? Math.log1p(e[k * n + k]) : -Infinity;
    for (let i = k + 1; i < n; i++) {
      const f = e[i * n + k] / pivot;
      if (f === 0) continue;
      for (let j = k + 1; j < n; j++) e[i * n + j] -= f * e[k * n + j];
      for (let j = 0; j < n; j++) d[i * n + j] -= f * d[k * n + j];
    }
  }
  let slope = 0;
  for (let c = 0; c < n; c++) {
    // Back substitution for column c, as far as its entry c.
    const y = new Float64Array(n);
    for (let i = n - 1; i >= c; i--) {
      let v = d[i * n + c];
      for (let j = i + 1; j < n; j++) v -= e[i * n + j] * y[j];
      y[i] = v / (1 + e[i * n + i]);
    }
    slope += y[c];
  }
  return { value, slope };
}

/** The matrices of the operator `B` at `s` and of its derivative. */
interface AiryOperator {
  b: Float64Array;
  db: Float64Array;
}

function airyOperator(s: f64): AiryOperator {
  const { x, w } = (rule ??= unitGaussLegendre(NODES));
  // Ai decays like exp(-2/3 t^1.5); stop where it lost exp(-40).
  const length = (Math.max(0, s) ** 1.5 + 60) ** (2 / 3) - s;
  const b = new Float64Array(NODES * NODES);
  const db = new Float64Array(NODES * NODES);
  for (let i = 0; i < NODES; i++) {
    for (let j = i; j < NODES; j++) {
      const at = s + length * (x[i] + x[j]);
      const weight = length * Math.sqrt(w[i] * w[j]);
      const value = at > 100 ? 0 : weight * airyAiScalar(at);
      const slope = at > 100 ? 0 : weight * airyAiPrimeScalar(at);
      b[i * NODES + j] = b[j * NODES + i] = value;
      db[i * NODES + j] = db[j * NODES + i] = slope;
    }
  }
  return { b, db };
}

/** `ln det(I - B)`. */
const logMinus = ({ b, db }: AiryOperator): LogDet => logDeterminant(b, db, -1, NODES);

/**
 * `ln det(I - B^2)`, the sum of `ln det(I - B)` and `ln det(I + B)`. These have opposite signs, and
 * in the upper tail their sum has no digits left.
 */
function logSquare({ b, db }: AiryOperator): LogDet {
  const square = new Float64Array(NODES * NODES);
  const slope = new Float64Array(NODES * NODES);
  for (let i = 0; i < NODES; i++) {
    for (let j = 0; j < NODES; j++) {
      let [v, d] = [0, 0];
      for (let k = 0; k < NODES; k++) {
        v += b[i * NODES + k] * b[k * NODES + j];
        d += db[i * NODES + k] * b[k * NODES + j] + b[i * NODES + k] * db[k * NODES + j];
      }
      square[i * NODES + j] = v;
      slope[i * NODES + j] = d;
    }
  }
  return logDeterminant(square, slope, -1, NODES);
}

/** `zeta'(-1)`. */
const ZETA_PRIME_M1 = -0.1654211437004509;

/** What differs between the three ensembles. */
interface Ensemble {
  mean: f64;
  variance: f64;
  skewness: f64;
  kurtosis: f64;
  /** Argument of the determinants per unit of the variable. */
  stretch: f64;
  /** Below this argument the left-tail expansion replaces the determinant. */
  cut: f64;
  logF: (operator: AiryOperator) => LogDet;
  /** Left-tail expansion of Baik, Buckingham and DiFranco (2008) at `-x`. */
  tail: (x: f64) => LogDet;
}

// The moments come from a 22-digit integration of the determinants.
const ENSEMBLES: Record<1 | 2 | 4, Ensemble> = {
  1: {
    mean: -1.206533574582025,
    variance: 1.607781034581361,
    skewness: 0.2934645240865233,
    kurtosis: 0.1652429384555593,
    stretch: 1,
    cut: -8.5,
    logF: logMinus,
    tail: (x) => ({
      value:
        (-11 / 48) * Math.LN2 +
        ZETA_PRIME_M1 / 2 -
        x ** 3 / 24 -
        x ** 1.5 / (3 * Math.SQRT2) -
        Math.log(x) / 16 +
        Math.log1p(-1 / (24 * Math.SQRT2 * x ** 1.5)),
      slope: (x * x) / 8 + Math.sqrt(x) / (2 * Math.SQRT2) + 1 / (16 * x),
    }),
  },
  2: {
    mean: -1.771086807411602,
    variance: 0.8131947928329578,
    skewness: 0.2240842036107303,
    kurtosis: 0.09344808766098314,
    stretch: 1,
    cut: -7,
    logF: logSquare,
    tail: (x) => ({
      value:
        Math.LN2 / 24 +
        ZETA_PRIME_M1 -
        x ** 3 / 12 -
        Math.log(x) / 8 +
        Math.log1p(3 / (64 * x ** 3)),
      slope: (x * x) / 4 + 1 / (8 * x),
    }),
  },
  4: {
    mean: -2.306884893241102,
    variance: 0.5177237207726758,
    skewness: 0.1655094943522618,
    kurtosis: 0.04919515659390011,
    stretch: Math.SQRT2,
    cut: -9.5,
    // F4 = (det(I - B) + det(I + B)) / 2 at sqrt(2) s, which is sqrt(F2) cosh of half the difference
    // of the logarithms.
    logF: (operator) => {
      const minus = logMinus(operator);
      const both = logSquare(operator);
      const half = both.value / 2 - minus.value;
      const halfSlope = both.slope / 2 - minus.slope;
      return {
        value: both.value / 2 + Math.log1p(2 * Math.sinh(half / 2) ** 2),
        slope: both.slope / 2 + halfSlope * Math.tanh(half),
      };
    },
    tail: (x) => ({
      value:
        (-35 / 48) * Math.LN2 +
        ZETA_PRIME_M1 / 2 -
        x ** 3 / 24 +
        x ** 1.5 / (3 * Math.SQRT2) -
        Math.log(x) / 16 +
        Math.log1p(1 / (24 * Math.SQRT2 * x ** 1.5)),
      slope: (x * x) / 8 - Math.sqrt(x) / (2 * Math.SQRT2) + 1 / (16 * x),
    }),
  },
};

/**
 * Tracy-Widom distribution: the limit law of the centered and scaled largest eigenvalue of the
 * Gaussian orthogonal (`beta = 1`), unitary (2) and symplectic (4) random matrix ensembles.
 * Wolfram: `TracyWidomDistribution[beta]`. For `beta = 4` the scale is the one with the variance
 * 0.51772; some authors multiply the variable by `sqrt(2)`.
 *
 * The distribution function is a Fredholm determinant on a Gauss-Legendre rule (Bornemann 2010).
 * Its error is about 1e-14 absolute and, in the upper tail, 1e-12 relative. Where the function is
 * below about 1e-13, an asymptotic expansion with a relative error of about 1e-4 replaces it.
 *
 * @param beta - Dyson index: 1, 2 (default) or 4
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * tracyWidomDist(2).cdf(-2); // 0.41322...
 * ```
 */
export function tracyWidomDist(beta: number = 2): Distribution {
  const fn = 'tracyWidomDist';
  _noIgnoredOptions(fn, arguments, 1);
  beta = _numberArg(fn, 'beta', beta);
  if (beta !== 1 && beta !== 2 && beta !== 4) {
    throw prefixedDomainError(fn, 'beta must be 1, 2 or 4');
  }
  const { stretch, cut, logF, tail, ...moments } = ENSEMBLES[beta];
  let last: { x: f64; at: LogDet } | undefined;
  /** `ln F` and its derivative in `x`; the last value is kept, since a density needs both. */
  const evaluate = (x: f64): LogDet => {
    if (last?.x === x) return last.at;
    const s = x * stretch;
    const { value, slope } = s < cut ? tail(-s) : logF(airyOperator(s));
    const at = { value: Math.min(0, value), slope: slope * stretch };
    last = { x, at };
    return at;
  };
  const logpdf = (x: f64): f64 => {
    const { value, slope } = evaluate(x);
    return slope > 0 ? value + Math.log(slope) : -Infinity;
  };
  const std = Math.sqrt(moments.variance);
  // Newton steps need few determinants, and the density comes with each of them.
  const invert = (p: f64, upper: boolean): f64 =>
    solveLogTail(
      Math.log(p),
      upper ? (x) => Math.log(-Math.expm1(evaluate(x).value)) : (x) => evaluate(x).value,
      logpdf,
      upper,
      [-Infinity, Infinity],
      moments.mean,
      std
    );
  const law = defineContinuousFamily({
    support: [-Infinity, Infinity],
    logpdf,
    cdf: (x) => Math.exp(evaluate(x).value),
    sf: (x) => -Math.expm1(evaluate(x).value),
    logcdf: (x) => evaluate(x).value,
    quantile: (p) => (p > 0.5 ? invert(1 - p, true) : invert(p, false)),
    isf: (q) => (q > 0.5 ? invert(1 - q, false) : invert(q, true)),
    ...moments,
    mode: numericMode(logpdf, moments.mean - 1, moments.mean + 0.5, 12),
    draw: (rng) => sampler(rng),
  });
  const sampler = tabulatedSampler({
    cdf: law.cdf,
    pdf: law.pdf,
    quantile: law.quantile,
    isf: law.isf,
    range: () => [moments.mean - 5 * std, moments.mean + 6 * std],
    cells: 128,
  });
  return law;
}
