/**
 * Kendall's tau and Spearman's rho of the copula families, and their inverses.
 *
 * @packageDocumentation
 */
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type f64 } from '../families/types.js';
import { quadGK } from '../families/family-core/quadrature.js';
import { bernoulliOverFactorial } from '../families/extended-families/law-helpers.js';

/** The rank correlations. */
export type RankCorrelationType = 'Kendall' | 'Spearman';

const TOLERANCE = { absTol: 1e-15, relTol: 1e-13, maxSubdivisions: 200 };

/** Debye function `D_n(x) = n x^-n int_0^x t^n / (e^t - 1) dt` for `x > 0`. */
function debye(n: 1 | 2, x: f64): f64 {
  // The integrand is below 1e-17 of the integral behind 60.
  const end = Math.min(x, 60);
  const integral = quadGK(
    (t) => (t === 0 ? (n === 1 ? 1 : 0) : t ** n / Math.expm1(t)),
    0,
    end,
    TOLERANCE
  );
  return (n * integral) / x ** n;
}

/** `sum_k B_2k / (2k)! x^(2k - 1) c(k)`, the Debye series for a small argument. */
function debyeSeries(x: f64, c: (k: number) => f64): f64 {
  let sum = 0;
  for (let k = 15; k >= 1; k--) sum += bernoulliOverFactorial(k) * x ** (2 * k - 1) * c(k);
  return sum;
}

function frankTau(theta: f64): f64 {
  const x = Math.abs(theta);
  const tau = x < 1.5 ? debyeSeries(x, (k) => 4 / (2 * k + 1)) : 1 - (4 * (1 - debye(1, x))) / x;
  return Math.sign(theta) * tau;
}

function frankSpearman(theta: f64): f64 {
  const x = Math.abs(theta);
  const rho =
    x < 1.5
      ? debyeSeries(x, (k) => 12 * (1 / (k + 1) - 1 / (2 * k + 1)))
      : 1 - (12 * (debye(1, x) - debye(2, x))) / x;
  return Math.sign(theta) * rho;
}

function claytonSpearman(theta: f64): f64 {
  if (theta === 0) return 0;
  if (theta === Infinity) return 1;
  // 12 int int (C(u, v) - u v) with v = u s on the half v < u.
  const inner = (u: f64): f64 => {
    const gap = -Math.expm1(theta * Math.log(u));
    return quadGK(
      (s) => s * (Math.exp(-Math.log1p(s ** theta * gap) / theta) - u),
      0,
      1,
      TOLERANCE
    );
  };
  return 24 * quadGK((u) => (u === 0 ? 0 : u * u * inner(u)), 0, 1, TOLERANCE);
}

function gumbelSpearman(alpha: f64): f64 {
  if (alpha === Infinity) return 1;
  // Pickands function A(t) = (t^alpha + (1 - t)^alpha)^(1 / alpha), symmetric about 1/2.
  const value = quadGK(
    (t) => {
      const ratio = t / (1 - t);
      const a = (1 - t) * Math.exp(Math.log1p(ratio ** alpha) / alpha);
      return 1 / (1 + a) ** 2;
    },
    0,
    0.5,
    TOLERANCE
  );
  return 24 * value - 3;
}

/**
 * Spearman's rho of the t copula: `(6 / pi) E[asin(rho sqrt(s t))]` with `s = G2 / (G1 + G2)` and
 * `t = G3 / (G1 + G3)` for independent gamma variables of the shape `nu / 2`. The trapezoid rule in
 * `ln(G2 / G1)` and `ln(G3 / G1)` converges geometrically.
 */
function studentSpearman(rho: f64, nu: f64): f64 {
  if (Math.abs(rho) === 1 || rho === 0) return rho;
  if (nu > 1e10) return (6 / Math.PI) * Math.asin(rho / 2);
  const a = nu / 2;
  const logNorm = _lgamma(3 * a) - 3 * _lgamma(a);
  const logDensity = (x: f64, y: f64): f64 => {
    const top = Math.max(0, x, y);
    return (
      logNorm +
      a * (x + y) -
      3 * a * (top + Math.log(Math.exp(-top) + Math.exp(x - top) + Math.exp(y - top)))
    );
  };
  const floor = logDensity(0, 0) - 42;
  const estimate = (h: f64): f64 => {
    let sum = 0;
    let mass = 0;
    const row = (x: f64): boolean => {
      // Along y the density has its maximum at ln((1 + e^x) / 2).
      const centre = Math.round(Math.log((1 + Math.exp(x)) / 2) / h) * h;
      if (logDensity(x, centre) < floor) return false;
      const s = 1 / (1 + Math.exp(-x));
      for (const side of [1, -1]) {
        for (let k = side === 1 ? 0 : 1; ; k++) {
          const y = centre + side * k * h;
          const log = logDensity(x, y);
          if (log < floor) break;
          const weight = Math.exp(log);
          mass += weight;
          sum += weight * Math.asin(rho * Math.sqrt(s / (1 + Math.exp(-y))));
        }
      }
      return true;
    };
    for (let k = 0; row(k * h); k++);
    for (let k = -1; row(k * h); k--);
    // The mass is 1 up to rounding: dividing by it removes the common error of the rule.
    return ((6 / Math.PI) * sum) / mass;
  };
  let h = Math.min(0.5, 1.5 / Math.sqrt(a));
  let value = estimate(h);
  for (let i = 0; i < 6; i++) {
    h /= 2;
    const next = estimate(h);
    const change = Math.abs(next - value);
    value = next;
    if (change < 1e-13) break;
  }
  return value;
}

/** A copula family with one parameter, for the rank correlations. */
export type RankFamily = 'gaussian' | 't' | 'clayton' | 'frank' | 'gumbel';

/** Rank correlation of two coordinates of a copula. */
export function rankCorrelation(
  family: RankFamily,
  type: RankCorrelationType,
  parameter: f64,
  nu: f64
): f64 {
  const kendall = type === 'Kendall';
  switch (family) {
    case 'gaussian':
      return kendall
        ? (2 / Math.PI) * Math.asin(parameter)
        : (6 / Math.PI) * Math.asin(parameter / 2);
    case 't':
      return kendall ? (2 / Math.PI) * Math.asin(parameter) : studentSpearman(parameter, nu);
    case 'clayton':
      return kendall ? parameter / (parameter + 2) : claytonSpearman(parameter);
    case 'frank':
      return parameter === 0 ? 0 : kendall ? frankTau(parameter) : frankSpearman(parameter);
    case 'gumbel':
      return kendall ? 1 - 1 / parameter : gumbelSpearman(parameter);
  }
}

/** Solve `f(x) = target` for an increasing `f` on `[lo, Infinity)` or `[lo, hi]`. */
function solveIncreasing(f: (x: f64) => f64, target: f64, lo: f64, hi: f64): f64 {
  let a = lo;
  let b = Math.min(hi, lo + 1);
  for (let i = 0; i < 200 && b < hi && f(b) < target; i++) {
    a = b;
    b = Math.min(hi, lo + 2 * (b - lo));
  }
  // Regula falsi steps with bisection as a guard (the Illinois rule).
  let fa = f(a) - target;
  let fb = f(b) - target;
  if (fa === 0) return a;
  let side = 0;
  let x = b;
  for (let i = 0; i < 200 && b - a > 1e-15 * Math.abs(b); i++) {
    x = i % 4 === 3 ? (a + b) / 2 : b - (fb * (b - a)) / (fb - fa);
    if (!(x > a && x < b)) x = (a + b) / 2;
    const fx = f(x) - target;
    if (fx === 0) return x;
    if (fx < 0) {
      [a, fa] = [x, fx];
      if (side === -1) fb /= 2;
      side = -1;
    } else {
      [b, fb] = [x, fx];
      if (side === 1) fa /= 2;
      side = 1;
    }
  }
  return x;
}

/** Parameter of a copula with the given rank correlation. */
export function parameterFromRank(
  family: RankFamily,
  type: RankCorrelationType,
  r: f64,
  nu: f64
): f64 {
  const kendall = type === 'Kendall';
  const inverse = (x: f64): f64 => rankCorrelation(family, type, x, nu);
  switch (family) {
    case 'gaussian':
      return kendall ? Math.sin((Math.PI / 2) * r) : 2 * Math.sin((Math.PI / 6) * r);
    case 't':
      if (kendall) return Math.sin((Math.PI / 2) * r);
      if (r === 0 || Math.abs(r) === 1) return r;
      return Math.sign(r) * solveIncreasing(inverse, Math.abs(r), 0, 1);
    case 'clayton':
      if (kendall) return (2 * r) / (1 - r);
      return r === 0 ? 0 : r === 1 ? Infinity : solveIncreasing(inverse, r, 0, 1e6);
    case 'frank':
      if (r === 0) return 0;
      if (Math.abs(r) === 1) return Math.sign(r) * Infinity;
      return Math.sign(r) * solveIncreasing(inverse, Math.abs(r), 0, 1e15);
    case 'gumbel':
      if (kendall) return 1 / (1 - r);
      return r === 0 ? 1 : r === 1 ? Infinity : solveIncreasing(inverse, r, 1, 1e6);
  }
}
