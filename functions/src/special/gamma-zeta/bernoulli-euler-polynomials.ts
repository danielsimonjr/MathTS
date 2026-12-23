/**
 * Bernoulli and Euler polynomials.
 *
 * The textbook sum over the Bernoulli numbers loses all digits from a degree of about 40, because
 * its terms are far larger than the value. Above degree 10 both are evaluated from the expansion
 * about the centre of symmetry `x = 1/2`, whose terms do not cancel on `[0, 1]`, and are moved to
 * another `x` by the difference equations (DLMF 24.4.1 and 24.4.2).
 *
 * @packageDocumentation
 */

import { bernoulli, combinations } from '../../typed/probability.js';
import { hurwitzZeta } from './hurwitz-eta-bernoulli-euler.js';

/** Largest degree; above it the polynomials return NaN. */
const MAX_DEGREE = 10_000;

/** Up to this degree the sum over the Bernoulli numbers keeps its digits. */
const SMALL_DEGREE = 10;

function asNumber(value: unknown, name: string): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${name}: expected a scalar result`);
  }
  return value;
}

/** `sum_k C(n, k) B_k x^(n - k)`. */
function bernoulliSum(n: number, x: number): number {
  let sum = 0;
  for (let k = 0; k <= n; k += 1) {
    const bk = asNumber(bernoulli(k), 'bernoulliPolynomial');
    const ck = asNumber(combinations(n, k), 'bernoulliPolynomial');
    sum += ck * bk * Math.pow(x, n - k);
  }
  return sum;
}

/** What tells the two families apart in the expansion about `x = 1/2`. */
interface Family {
  /** The terms are `coefficient(m) (-1)^m / period^(2m)` times `t^(n - 2m) / (n - 2m)!`. */
  period: number;
  coefficient: (m: number) => number;
}

const BERNOULLI: Family = {
  period: 2 * Math.PI,
  // 2 eta(2m)
  coefficient: (m) =>
    m === 0 ? 1 : m > 30 ? 2 : 2 * (1 - Math.pow(2, 1 - 2 * m)) * hurwitzZeta(2 * m, 1),
};

const EULER: Family = {
  period: Math.PI,
  // 4 beta(2m + 1) / pi
  coefficient: (m) => {
    if (m === 0) return 1;
    const s = 2 * m + 1;
    const beta = m > 20 ? 1 : (hurwitzZeta(s, 0.25) - hurwitzZeta(s, 0.75)) * Math.pow(4, -s);
    return (4 * beta) / Math.PI;
  },
};

/** The polynomial at `1/2 + t`, `|t| <= 1/2`, divided by `n! / period^n`. */
function scaledCentral(family: Family, n: number, t: number): number {
  const u = family.period * t;
  let sum = 0;
  // power = u^j / j! with j = n - 2m, from the smallest j
  let power = n % 2 === 0 ? 1 : u;
  for (let j = n % 2; j <= n; j += 2) {
    const m = (n - j) / 2;
    const term = (m % 2 === 0 ? 1 : -1) * family.coefficient(m) * power;
    sum += term;
    if (j > 2 * Math.abs(u) && Math.abs(power) < 1e-18 * Math.abs(sum)) break;
    power *= ((u / (j + 1)) * u) / (j + 2);
  }
  return sum;
}

/** The polynomial at `1/2 + t` for `|t| > n`, where the terms decrease from the first one. */
function farFromCentre(family: Family, n: number, t: number): number {
  let sum = 1;
  let factor = 1;
  const scale = family.period * t;
  for (let m = 1; 2 * m <= n; m += 1) {
    factor *= -((n - 2 * m + 2) / scale) * ((n - 2 * m + 1) / scale);
    const term = family.coefficient(m) * factor;
    sum += term;
    if (Math.abs(term) < 1e-18 * Math.abs(sum)) break;
  }
  return Math.pow(t, n) * sum;
}

/** `a * e^logScale + b`, where an overflow of either part goes to the larger one. */
function addScaled(a: number, scale: number, logScale: number, b: number, logB: number): number {
  const first = a * scale;
  if (Number.isFinite(first) && Number.isFinite(b)) return first + b;
  return Math.log(Math.abs(a)) + logScale > logB ? first : b;
}

function evaluate(family: Family, n: number, x: number): number {
  const isBernoulli = family === BERNOULLI;
  if (!Number.isFinite(x)) return x === -Infinity && n % 2 === 1 ? -Infinity : Infinity;
  if (x < 0) {
    // Reflection x -> 1 - x keeps the digits of the distance from the centre.
    return (n % 2 === 0 ? 1 : -1) * evaluateRight(family, isBernoulli, n, 0.5 - x);
  }
  return evaluateRight(family, isBernoulli, n, x - 0.5);
}

/** The polynomial at `1/2 + t` for `t >= -1/2`. */
function evaluateRight(family: Family, isBernoulli: boolean, n: number, t: number): number {
  if (t > n) return farFromCentre(family, n, t);
  const steps = Math.max(0, Math.ceil(t - 0.5));
  const t0 = t - steps;
  let scale = 1;
  let logScale = 0;
  for (let i = 1; i <= n; i += 1) {
    scale *= i / family.period;
    logScale += Math.log(i / family.period);
  }
  // B_n(0) = B_n(1) = 0 for odd n > 1 and E_n(0) = E_n(1) = 0 for even n > 0
  const vanishes = Math.abs(t0) === 0.5 && (n % 2 === 1) === isBernoulli;
  const base = vanishes ? 0 : scaledCentral(family, n, t0);
  // B_n(y + 1) = B_n(y) + n y^(n - 1) and E_n(y + 1) = 2 y^n - E_n(y)
  const exponent = isBernoulli ? n - 1 : n;
  let sum = 0;
  let sign = 1;
  for (let j = 0; j < steps; j += 1) {
    const y = 0.5 + t0 + (steps - 1 - j);
    const term = Math.pow(y, exponent);
    sum += sign * term;
    if (!Number.isFinite(sum) || term < 1e-19 * Math.abs(sum)) break;
    if (!isBernoulli) sign = -sign;
  }
  const weight = isBernoulli ? n : 2;
  const logSum = Math.log(weight) + exponent * Math.log(Math.max(0, t - 0.5));
  const signOfBase = isBernoulli || steps % 2 === 0 ? 1 : -1;
  return addScaled(signOfBase * base, scale, logScale, weight * sum, logSum);
}

function checkDegree(name: string, n: number): void {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`${name}: n must be a non-negative integer`);
  }
}

/**
 * Bernoulli polynomial `B_n(x) = Σ_k C(n,k) B_k x^{n−k}` (with `B_1 = −1/2`).
 * Returns `NaN` for `n` above 10000 and an infinity where the value exceeds the doubles.
 *
 * @example
 * bernoulliPolynomial(2, 0.5) // -0.08333333333333334
 */
export function bernoulliPolynomial(n: number, x: number): number {
  checkDegree('bernoulliPolynomial', n);
  if (n > MAX_DEGREE || Number.isNaN(x)) return NaN;
  if (n === 0) return 1;
  return n <= SMALL_DEGREE && Number.isFinite(x) ? bernoulliSum(n, x) : evaluate(BERNOULLI, n, x);
}

/**
 * Euler polynomial `E_n(x) = 2/(n+1) · (B_{n+1}(x) − 2^{n+1} B_{n+1}(x/2))`.
 * Returns `NaN` for `n` above 10000 and an infinity where the value exceeds the doubles.
 *
 * @example
 * eulerPolynomial(2, 0.5) // -0.25
 * eulerPolynomial(1, 0)   // -0.5
 */
export function eulerPolynomial(n: number, x: number): number {
  checkDegree('eulerPolynomial', n);
  if (n > MAX_DEGREE || Number.isNaN(x)) return NaN;
  if (n === 0) return 1;
  if (n > SMALL_DEGREE || !Number.isFinite(x)) return evaluate(EULER, n, x);
  const m = n + 1;
  return (2 / m) * (bernoulliSum(m, x) - Math.pow(2, m) * bernoulliSum(m, x / 2));
}
