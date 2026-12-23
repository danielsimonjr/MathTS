/**
 * Archimedean copulas `C(u) = psi(sum psi^-1(u_i))` in any dimension: Clayton, Frank and Gumbel, with
 * the densities of Hofert, Maechler and McNeil (2012) written as sums of positive terms, and the
 * sampler of Marshall and Olkin.
 *
 * @packageDocumentation
 */
import { type f64 } from '../families/types.js';
import { log1mexp, logSumExp2, logSumExpArray } from '../families/family-core/tail-math.js';
import { openUniform } from '../families/parametric-families/family-helper.js';
import { gammaSampleRng } from '../probability-laws/gamma-sample.js';
import { productCopula, type CopulaFunctions } from './copula-kernel.js';

const exponential = (rng: () => number): f64 => -Math.log(openUniform(rng));
const total = (v: readonly f64[]): f64 => v.reduce((a, b) => a + b, 0);

/** Clayton copula with `theta >= 0`. */
export function claytonCopula(dimension: number, theta: f64): CopulaFunctions {
  if (theta === 0) return productCopula(dimension);
  /** `log(sum u_i^-theta - d + 1)`. */
  const logSum = (u: readonly f64[]): f64 => {
    const a = u.map((v) => -theta * Math.log(v));
    const top = Math.max(...a);
    if (top < 1) return Math.log1p(total(a.map(Math.expm1)));
    if (top === Infinity) return Infinity;
    // Every term is at most 1, and the largest one is exactly 1.
    return (
      top + Math.log(total(a.map((v) => Math.exp(v - top))) - (dimension - 1) * Math.exp(-top))
    );
  };
  let logNorm = 0;
  for (let k = 1; k < dimension; k++) logNorm += Math.log1p(k * theta);
  return {
    dimension,
    cdf: (u) => Math.exp(-logSum(u) / theta),
    logpdf: (u) =>
      logNorm - (1 + theta) * total(u.map(Math.log)) - (dimension + 1 / theta) * logSum(u),
    draw: (rng) => {
      const v = gammaSampleRng(1 / theta, rng);
      return Array.from({ length: dimension }, () =>
        Math.exp(-Math.log1p(exponential(rng) / v) / theta)
      );
    },
    pair: () => claytonCopula(2, theta),
  };
}

/** Eulerian numbers `A(n, 0..n-1)`, the coefficients of the polylogarithm of order `-n`. */
function eulerianNumbers(n: number): f64[] {
  let row = [1];
  for (let m = 2; m <= n; m++) {
    row = Array.from(
      { length: m },
      (_, k) => (k + 1) * (row[k] ?? 0) + (m - k) * (row[k - 1] ?? 0)
    );
  }
  return row;
}

/** Frank copula: any `theta` for two coordinates, `theta >= 0` for more. */
export function frankCopula(dimension: number, theta: f64): CopulaFunctions {
  if (theta === 0) return productCopula(dimension);
  if (theta < 0) {
    // V -> 1 - V changes the sign of theta.
    const mirror = frankTerms(-theta, 2);
    const a = -theta;
    const logExpm1 = (x: f64): f64 => x + log1mexp(x);
    const copula: CopulaFunctions = {
      dimension: 2,
      cdf: ([u, v]) => {
        if (u === 0 || v === 0) return 0;
        const l = logExpm1(a * u) + logExpm1(a * v) - logExpm1(a);
        return logSumExp2(0, l) / a;
      },
      logpdf: ([u, v]) => mirror.logDensity([u, 1 - v], [1 - u, v]),
      draw: (rng) => {
        // Inverse of the conditional law of V given U = u.
        const u = openUniform(rng);
        const w = openUniform(rng);
        // For theta > 0: e^(-theta v) = ((1 - w) e^(-theta u) + w e^-theta) / (w + (1 - w) e^(-theta u)).
        const [log, rest] = [Math.log(w), Math.log1p(-w) - a * u];
        return [u, Math.min(1, 1 + (logSumExp2(rest, log - a) - logSumExp2(log, rest)) / a)];
      },
      pair: () => copula,
    };
    return copula;
  }
  const terms = frankTerms(theta, dimension);
  return {
    dimension,
    cdf: (u) => {
      if (u.some((v) => v === 0)) return 0;
      const { logH, logGap } = terms.product(
        u,
        u.map((v) => 1 - v)
      );
      return Math.min(...u, (logH < -Math.LN2 ? -Math.log1p(-Math.exp(logH)) : -logGap) / theta);
    },
    logpdf: (u) =>
      terms.logDensity(
        u,
        u.map((v) => 1 - v)
      ),
    draw: (rng) => {
      // A logarithmic-series variable with the parameter 1 - e^-theta (Kemp).
      const p = -Math.expm1(-theta);
      const a = theta * openUniform(rng);
      // The logarithm of the variable, which can overflow. Above e^36 it is as good as continuous.
      const ratio = Math.log(exponential(rng)) - (a > 40 ? -a : Math.log(-log1mexp(a)));
      const logV = ratio > 36 ? ratio : Math.log(Math.floor(1 + Math.exp(ratio)));
      return Array.from({ length: dimension }, () => {
        const logT = Math.log(exponential(rng)) - logV;
        const t = Math.exp(logT);
        const factor = p * Math.exp(-t);
        if (factor < 0.5) return Math.min(1, -Math.log1p(-factor) / theta);
        // 1 - p e^-t = (1 - e^-t) + e^(-theta - t).
        const log = logSumExp2(logT < -37 ? logT : log1mexp(t), -theta - t);
        return Math.min(1, -log / theta);
      });
    },
    pair: () => frankCopula(2, theta),
  };
}

/** The common terms of the Frank copula for `theta > 0`; `w` holds the values `1 - u`. */
function frankTerms(theta: f64, dimension: number) {
  const logQ = log1mexp(theta);
  const euler = eulerianNumbers(dimension - 1).map(Math.log);
  /** `log h` and `log(1 - h)` for `h = q^(1-d) prod (1 - e^(-theta u_i))`, `q = 1 - e^-theta`. */
  const product = (u: readonly f64[], w: readonly f64[]): { logH: f64; logGap: f64 } => {
    let logH = logQ;
    let logGap = -theta;
    u.forEach((v, i) => {
      // A factor r in (0, 1]: 1 - h r = (1 - h) + h (1 - r).
      const logR = log1mexp(theta * v) - logQ;
      const logRest = w[i] > 0 ? -theta * v + log1mexp(theta * w[i]) - logQ : -Infinity;
      logGap = logSumExp2(logGap, logH + logRest);
      logH += logR;
    });
    return { logH, logGap };
  };
  const logDensity = (u: readonly f64[], w: readonly f64[]): f64 => {
    const { logH, logGap } = product(u, w);
    const n = dimension - 1;
    const polynomial = logSumExpArray(euler.map((e, k) => e + k * logH));
    return n * (Math.log(theta) - logQ) + polynomial - (n + 1) * logGap - theta * total(u);
  };
  return { product, logDensity };
}

/** Gumbel copula with `alpha >= 1`. */
export function gumbelCopula(dimension: number, alpha: f64): CopulaFunctions {
  if (alpha === 1) return productCopula(dimension);
  const beta = 1 / alpha;
  // (-1)^d psi^(d)(t) = psi(t) t^-d sum_k a_(d,k) t^(beta k): a positive recursion.
  let coefficients = [1];
  for (let d = 0; d < dimension; d++) {
    coefficients = Array.from(
      { length: d + 2 },
      (_, k) => beta * (coefficients[k - 1] ?? 0) + (d - beta * k) * (coefficients[k] ?? 0)
    );
  }
  const logCoefficients = coefficients.map((c) => Math.log(Math.max(0, c)));
  /** `log t` with `t = sum (-log u_i)^alpha`. */
  const logSum = (u: readonly f64[]): f64 => {
    const x = u.map((v) => -Math.log(v));
    const top = Math.max(...x);
    if (top === 0 || top === Infinity) return Math.log(top);
    return alpha * Math.log(top) + Math.log(total(x.map((v) => (v / top) ** alpha)));
  };
  return {
    dimension,
    cdf: (u) => Math.exp(-Math.exp(beta * logSum(u))),
    logpdf: (u) => {
      const logT = logSum(u);
      const polynomial = logSumExpArray(logCoefficients.map((c, k) => c + k * beta * logT));
      return (
        polynomial -
        Math.exp(beta * logT) -
        dimension * logT +
        dimension * Math.log(alpha) +
        total(u.map((v) => (alpha - 1) * Math.log(-Math.log(v)) - Math.log(v)))
      );
    },
    draw: (rng) => {
      // Positive stable variable of the index beta (Kanter).
      const angle = Math.PI * openUniform(rng);
      const logA =
        Math.log(Math.sin((1 - beta) * angle)) +
        (beta / (1 - beta)) * Math.log(Math.sin(beta * angle)) -
        Math.log(Math.sin(angle)) / (1 - beta);
      const logV = ((1 - beta) / beta) * (logA - Math.log(exponential(rng)));
      return Array.from({ length: dimension }, () =>
        Math.exp(-Math.exp(beta * (Math.log(exponential(rng)) - logV)))
      );
    },
    pair: () => gumbelCopula(2, alpha),
  };
}

/** Farlie-Gumbel-Morgenstern copula, `alpha` in [-1, 1]. */
export function fgmCopula(alpha: f64): CopulaFunctions {
  const copula: CopulaFunctions = {
    dimension: 2,
    cdf: ([u, v]) => u * v * (1 + alpha * (1 - u) * (1 - v)),
    logpdf: ([u, v]) => Math.log1p(alpha * (1 - 2 * u) * (1 - 2 * v)),
    draw: (rng) => {
      const [u, w] = [rng(), rng()];
      const a = alpha * (1 - 2 * u);
      // Root in [0, 1] of a v^2 - (1 + a) v + w = 0.
      return [u, (2 * w) / (1 + a + Math.sqrt((1 + a) ** 2 - 4 * a * w))];
    },
    pair: () => copula,
  };
  return copula;
}

/** Ali-Mikhail-Haq copula, `alpha` in [-1, 1]. */
export function amhCopula(alpha: f64): CopulaFunctions {
  const copula: CopulaFunctions = {
    dimension: 2,
    cdf: ([u, v]) => (u === 0 || v === 0 ? 0 : (u * v) / (1 - alpha * (1 - u) * (1 - v))),
    logpdf: ([u, v]) => {
      const [x, y] = [1 - u, 1 - v];
      const gap = 1 - alpha * x * y;
      // The numerator 1 + alpha ((1 + u)(1 + v) - 3) + alpha^2 x y, without cancellation at alpha = 1.
      const top = (1 - alpha) * (1 - alpha * x * y) + 2 * alpha * u * v;
      return Math.log(top) - 3 * Math.log(gap);
    },
    draw: (rng) => {
      const [u, w] = [openUniform(rng), openUniform(rng)];
      const a = alpha * (1 - u);
      // The conditional law v (1 - alpha (1 - v)) / (1 - a (1 - v))^2 = w is quadratic in v.
      const square = w * a * a - alpha;
      const linear = 2 * w * a * (1 - a) - (1 - alpha);
      const constant = w * (1 - a) ** 2;
      const root = Math.sqrt(Math.max(0, linear * linear - 4 * square * constant));
      return [u, Math.min(1, (2 * constant) / (root - linear))];
    },
    pair: () => copula,
  };
  return copula;
}
