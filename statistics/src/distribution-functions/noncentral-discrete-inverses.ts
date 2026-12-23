/**
 * `scipy.special` (cdflib) tail probabilities and parameter inverses (#1631) of the negative
 * binomial, Poisson, normal, noncentral F and noncentral t distributions.
 *
 * Conventions shared by every function here:
 * - The argument order is that of `scipy.special`.
 * - A non-number argument throws a TypeError. An argument outside the parameter range gives `NaN`.
 * - An inverse with respect to a parameter gives `NaN` when no value of the parameter reaches the
 *   probability. (SciPy returns a search bound such as `1e100` for some of these cases.)
 *
 * @packageDocumentation
 */

import {
  betaincScalar,
  erfcScalar,
  gammaincScalar,
  gammaincpScalar,
  lgammaScalar,
} from '@danielsimonjr/mathts-core/special';
import { normalQuantile } from './cdf-quantile.js';
import { betaincinv, gammainccinv } from './scipy-special-aliases.js';

/** Check the argument types; true when an argument is NaN. */
function anyNaN(fn: string, args: Readonly<Record<string, number>>): boolean {
  let nan = false;
  for (const [label, v] of Object.entries(args)) {
    if (typeof v !== 'number') {
      throw new TypeError(
        `${fn}: ${label} must be a number, got ${v === null ? 'null' : typeof v}`
      );
    }
    nan ||= Number.isNaN(v);
  }
  return nan;
}

/** Lower and upper tail probability of a distribution at one point, each with its own accuracy. */
interface Tails {
  lower: number;
  upper: number;
}

/**
 * The signed distance of a distribution from the probability `p`. It compares the smaller tail, so a
 * `p` close to 0 or 1 keeps its relative accuracy.
 */
function tailGap(t: Tails, p: number): number {
  return p <= 0.5 ? (t.lower - p) / p : (1 - p - t.upper) / (1 - p);
}

/** A root of `f` in the bracket `[a, b]` (values `fa`, `fb` of opposite sign), by Brent's method. */
function brent(f: (x: number) => number, a: number, b: number, fa: number, fb: number): number {
  let c = a;
  let fc = fa;
  let d = b - a;
  let e = d;
  for (let iter = 0; iter < 200; iter++) {
    if (fb > 0 === fc > 0) {
      c = a;
      fc = fa;
      d = b - a;
      e = d;
    }
    if (Math.abs(fc) < Math.abs(fb)) {
      a = b;
      b = c;
      c = a;
      fa = fb;
      fb = fc;
      fc = fa;
    }
    const tol = 2.3e-16 * Math.abs(b) + Number.MIN_VALUE;
    const half = 0.5 * (c - b);
    if (Math.abs(half) <= tol || fb === 0) return b;
    if (Math.abs(e) >= tol && Math.abs(fa) > Math.abs(fb)) {
      const s = fb / fa;
      let p: number;
      let q: number;
      if (a === c) {
        p = 2 * half * s;
        q = 1 - s;
      } else {
        const u = fa / fc;
        const r = fb / fc;
        p = s * (2 * half * u * (u - r) - (b - a) * (r - 1));
        q = (u - 1) * (r - 1) * (s - 1);
      }
      if (p > 0) q = -q;
      p = Math.abs(p);
      if (2 * p < Math.min(3 * half * q - Math.abs(tol * q), Math.abs(e * q))) {
        e = d;
        d = p / q;
      } else {
        d = half;
        e = d;
      }
    } else {
      d = half;
      e = d;
    }
    a = b;
    fa = fb;
    b += Math.abs(d) > tol ? d : half > 0 ? tol : -tol;
    fb = f(b);
  }
  return b;
}

/**
 * Solve `g(x) = 0` for `x` in `(lo, hi)`, `lo > 0`. The search widens a bracket by a growing factor on
 * both sides of `start`, so of two roots it takes the one nearest to `start` on the log scale.
 * Returns NaN when no sign change exists.
 */
function solvePositive(g: (x: number) => number, start: number, lo: number, hi: number): number {
  let left = start;
  let right = start;
  let gLeft = g(start);
  let gRight = gLeft;
  if (gLeft === 0) return start;
  let factor = 1.5;
  while (left > lo || right < hi) {
    if (right < hi) {
      const next = Math.min(hi, right * factor);
      const gNext = g(next);
      if (gNext > 0 !== gRight > 0) return brent(g, right, next, gRight, gNext);
      right = next;
      gRight = gNext;
    }
    if (left > lo) {
      const next = Math.max(lo, left / factor);
      const gNext = g(next);
      if (gNext > 0 !== gLeft > 0) return brent(g, next, left, gNext, gLeft);
      left = next;
      gLeft = gNext;
    }
    factor = Math.min(factor * 1.3, 1e6);
  }
  return NaN;
}

/** Solve `g(x) = 0` for a real `x`, widening a bracket around `start` by a growing step. */
function solveReal(g: (x: number) => number, start: number, limit: number): number {
  let left = start;
  let right = start;
  let gLeft = g(start);
  let gRight = gLeft;
  if (gLeft === 0) return start;
  let step = 0.5;
  while (left > -limit || right < limit) {
    if (right < limit) {
      const next = Math.min(limit, right + step);
      const gNext = g(next);
      if (gNext > 0 !== gRight > 0) return brent(g, right, next, gRight, gNext);
      right = next;
      gRight = gNext;
    }
    if (left > -limit) {
      const next = Math.max(-limit, left - step);
      const gNext = g(next);
      if (gNext > 0 !== gLeft > 0) return brent(g, next, left, gNext, gLeft);
      left = next;
      gLeft = gNext;
    }
    step *= 2;
  }
  return NaN;
}

// =============================================================================
// Negative binomial
// =============================================================================

/** Both tails of the negative binomial CDF continued to a real `k` (`I_p(n, k + 1)`). */
function nbinomTails(k: number, n: number, p: number): Tails {
  return { lower: betaincScalar(n, k + 1, p), upper: betaincScalar(k + 1, n, 1 - p) };
}

/**
 * Negative binomial survival function (`scipy.special.nbdtrc`): the probability of more than `k` failures
 * before the `n`-th success, `Σ_{j>k} C(n+j-1, j) pⁿ (1-p)^j`.
 *
 * @param k - Number of failures, rounded down
 * @param n - Number of successes, `n > 0`
 * @param p - Probability of a success, in `[0, 1]`
 *
 * @example
 * nbdtrc(2, 3, 0.5) // 0.5
 */
export function nbdtrc(k: number, n: number, p: number): number {
  if (anyNaN('nbdtrc', { k, n, p })) return NaN;
  if (k < 0 || !(n > 0) || !Number.isFinite(n) || p < 0 || p > 1) return NaN;
  if (k === Infinity || p === 1) return 0;
  if (p === 0) return 1;
  return betaincScalar(Math.floor(k) + 1, n, 1 - p);
}

/**
 * Inverse of `nbdtr` with respect to `p` (`scipy.special.nbdtri`): the success probability with
 * `nbdtr(k, n, p) = y`.
 *
 * @param k - Number of failures, rounded down
 * @param n - Number of successes, `n > 0`
 * @param y - Probability in `[0, 1]`
 *
 * @example
 * nbdtri(2, 3, 0.5) // 0.5
 */
export function nbdtri(k: number, n: number, y: number): number {
  if (anyNaN('nbdtri', { k, n, y })) return NaN;
  if (k < 0 || !Number.isFinite(k) || !(n > 0) || !Number.isFinite(n) || y < 0 || y > 1) return NaN;
  return betaincinv(n, Math.floor(k) + 1, y);
}

/**
 * Inverse of `nbdtr` with respect to `k` (`scipy.special.nbdtrik`): the real `k >= 0` with
 * `I_p(n, k + 1) = y`. The result is not rounded to an integer. It is 0 when `y` is at most the
 * probability `pⁿ` of no failure.
 *
 * @param y - Probability in `[0, 1]`
 * @param n - Number of successes, `n > 0`
 * @param p - Probability of a success, in `(0, 1]`
 *
 * @example
 * nbdtrik(0.5, 3, 0.5) // 2
 */
export function nbdtrik(y: number, n: number, p: number): number {
  if (anyNaN('nbdtrik', { y, n, p })) return NaN;
  if (y < 0 || y > 1 || !(n > 0) || !Number.isFinite(n) || !(p > 0) || p > 1) return NaN;
  if (y <= Math.pow(p, n)) return 0;
  if (y === 1) return Infinity;
  return solvePositive(
    (k) => tailGap(nbinomTails(k, n, p), y),
    Math.max(1, (n * (1 - p)) / p),
    1e-300,
    1e300
  );
}

/**
 * Inverse of `nbdtr` with respect to `n` (`scipy.special.nbdtrin`): the real number of successes `n > 0`
 * with `nbdtr(k, n, p) = y`.
 *
 * @param k - Number of failures, `k >= 0` (a real number, as in SciPy)
 * @param y - Probability in `(0, 1)`
 * @param p - Probability of a success, in `(0, 1)`
 *
 * @example
 * nbdtrin(3, 0.5, 0.5) // 4
 */
export function nbdtrin(k: number, y: number, p: number): number {
  if (anyNaN('nbdtrin', { k, y, p })) return NaN;
  if (k < 0 || !Number.isFinite(k) || !(y > 0) || !(y < 1) || !(p > 0) || !(p < 1)) return NaN;
  const start = Math.max(1, ((k + 1) * p) / (1 - p));
  return solvePositive((n) => tailGap(nbinomTails(k, n, p), y), start, 1e-300, 1e300);
}

// =============================================================================
// Poisson
// =============================================================================

/**
 * Poisson survival function (`scipy.special.pdtrc`): the probability of more than `k` events,
 * `Σ_{j>k} e^{-m} m^j / j!`.
 *
 * @param k - Number of events, rounded down
 * @param m - Mean, `m >= 0`
 *
 * @example
 * pdtrc(2, 3) // 0.5768099188731566
 */
export function pdtrc(k: number, m: number): number {
  if (anyNaN('pdtrc', { k, m })) return NaN;
  if (k < 0 || m < 0) return NaN;
  if (m === 0) return 0;
  if (k === Infinity) return m === Infinity ? NaN : 0;
  if (m === Infinity) return 1;
  return gammaincScalar(Math.floor(k) + 1, m);
}

/**
 * Inverse of `pdtr` with respect to the mean (`scipy.special.pdtri`): the `m >= 0` with
 * `pdtr(k, m) = y`.
 *
 * @param k - Number of events, rounded down
 * @param y - Probability in `[0, 1]`
 *
 * @example
 * pdtri(2, 0.3) // 3.615567665865991
 */
export function pdtri(k: number, y: number): number {
  if (anyNaN('pdtri', { k, y })) return NaN;
  if (k < 0 || !Number.isFinite(k) || y < 0 || y > 1) return NaN;
  return gammainccinv(Math.floor(k) + 1, y);
}

/**
 * Inverse of `pdtr` with respect to `k` (`scipy.special.pdtrik`): the real `k >= 0` with
 * `Q(k + 1, m) = p`. The result is not rounded to an integer. It is 0 when `p` is at most the
 * probability `e^{-m}` of no event.
 *
 * @param p - Probability in `[0, 1]`
 * @param m - Mean, `m >= 0`
 *
 * @example
 * pdtrik(0.5, 3) // 2.326737010766855
 */
export function pdtrik(p: number, m: number): number {
  if (anyNaN('pdtrik', { p, m })) return NaN;
  if (p < 0 || p > 1 || m < 0 || !Number.isFinite(m)) return NaN;
  if (p <= Math.exp(-m)) return 0;
  if (p === 1) return Infinity;
  return solvePositive(
    (k) => tailGap({ lower: gammaincpScalar(k + 1, m), upper: gammaincScalar(k + 1, m) }, p),
    Math.max(1, m),
    1e-300,
    1e300
  );
}

// =============================================================================
// Normal
// =============================================================================

/**
 * Mean of the normal distribution with the standard deviation `std` whose CDF at `x` is `p`
 * (`scipy.special.nrdtrimn`): `x - std · Φ⁻¹(p)`.
 *
 * @param p - Probability in `(0, 1)`
 * @param std - Standard deviation, `std > 0`
 * @param x - Quantile
 *
 * @example
 * nrdtrimn(0.3, 2, 1) // 2.048801025416082
 */
export function nrdtrimn(p: number, std: number, x: number): number {
  if (anyNaN('nrdtrimn', { p, std, x })) return NaN;
  if (!(p > 0) || !(p < 1) || !(std > 0) || !Number.isFinite(std)) return NaN;
  return x - std * normalQuantile(p);
}

/**
 * Standard deviation of the normal distribution with the mean `mn` whose CDF at `x` is `p`
 * (`scipy.special.nrdtrisd`): `(x - mn) / Φ⁻¹(p)`. As in SciPy, the result is negative when `x` lies on
 * the side of the mean that `p` excludes, and no such distribution exists.
 *
 * @param mn - Mean
 * @param p - Probability in `(0, 1)`
 * @param x - Quantile
 *
 * @example
 * nrdtrisd(1, 0.3, 0) // 1.9069394017864898
 */
export function nrdtrisd(mn: number, p: number, x: number): number {
  if (anyNaN('nrdtrisd', { mn, p, x })) return NaN;
  if (!(p > 0) || !(p < 1)) return NaN;
  return (x - mn) / normalQuantile(p);
}

// =============================================================================
// Noncentral F
// =============================================================================

/**
 * `Σ_j Pois(j; mean) · I_w(a + j, b)` (`shiftB` false) or `Σ_j Pois(j; mean) · I_w(a, b + j)` (`shiftB`
 * true). Every term is positive. The incomplete beta function is evaluated once and then follows
 * its recurrence in the direction in which the correction terms add up.
 */
function poissonBetaMixture(
  mean: number,
  a: number,
  b: number,
  w: number,
  shiftB: boolean
): number {
  if (w <= 0) return 0;
  if (w >= 1) return 1;
  const spread = 9 * Math.sqrt(mean) + 45;
  const first = Math.max(0, Math.floor(mean - spread));
  const last = Math.ceil(mean + spread);
  const lnMean = Math.log(mean);
  const weight = (j: number): number =>
    mean === 0 ? (j === 0 ? 1 : 0) : Math.exp(j * lnMean - mean - lgammaScalar(j + 1));
  // w^a (1-w)^b Γ(a+b) / (Γ(a) Γ(b)); with it I_w(a, b) - I_w(a+1, b) = D/a and
  // I_w(a, b+1) - I_w(a, b) = D/b.
  const density = (x: number, y: number): number =>
    Math.exp(
      x * Math.log(w) + y * Math.log1p(-w) + lgammaScalar(x + y) - lgammaScalar(x) - lgammaScalar(y)
    );
  let sum = 0;
  if (shiftB) {
    let value = betaincScalar(a, b + first, w);
    for (let j = first; j <= last; j++) {
      sum += weight(j) * value;
      value += density(a, b + j) / (b + j);
    }
  } else {
    let value = betaincScalar(a + last, b, w);
    for (let j = last; j >= first; j--) {
      sum += weight(j) * value;
      if (j > 0) value += density(a + j - 1, b) / (a + j - 1);
    }
  }
  return Math.min(1, sum);
}

/** Both tails of the noncentral F distribution. */
function noncentralFTails(f: number, dfn: number, dfd: number, nc: number): Tails {
  if (f <= 0) return { lower: 0, upper: 1 };
  if (f === Infinity) return { lower: 1, upper: 0 };
  const u = dfn * f;
  const w = u / (u + dfd);
  const v = dfd / (u + dfd);
  return {
    lower: poissonBetaMixture(nc / 2, dfn / 2, dfd / 2, w, false),
    upper: poissonBetaMixture(nc / 2, dfd / 2, dfn / 2, v, true),
  };
}

/** Range of a degrees-of-freedom search (above it, `ln Γ` differences lose their accuracy). */
const DF_LOW = 1e-8;
const DF_HIGH = 1e10;

/** Largest noncentrality of an inverse (the cost grows as its square root). */
const NC_HIGH = 1e8;

/**
 * Quantile of the noncentral F distribution (`scipy.special.ncfdtri`): the `f >= 0` with
 * `P(F <= f) = p`.
 *
 * @param dfn - Numerator degrees of freedom, `> 0`
 * @param dfd - Denominator degrees of freedom, `> 0`
 * @param nc - Noncentrality, `>= 0`
 * @param p - Probability in `[0, 1]`
 *
 * @example
 * ncfdtri(2, 3, 1.5, 0.5) // 1.6432727170385717
 */
export function ncfdtri(dfn: number, dfd: number, nc: number, p: number): number {
  if (anyNaN('ncfdtri', { dfn, dfd, nc, p })) return NaN;
  if (!(dfn > 0) || !(dfd > 0) || !Number.isFinite(dfn + dfd)) return NaN;
  if (nc < 0 || nc > NC_HIGH || p < 0 || p > 1) return NaN;
  if (p === 0) return 0;
  if (p === 1) return Infinity;
  return solvePositive(
    (f) => tailGap(noncentralFTails(f, dfn, dfd, nc), p),
    1 + nc / dfn,
    1e-300,
    1e300
  );
}

/**
 * Inverse of the noncentral F CDF with respect to `dfd` (`scipy.special.ncfdtridfd`).
 *
 * @param dfn - Numerator degrees of freedom, `> 0`
 * @param p - Probability in `(0, 1)`
 * @param nc - Noncentrality, `>= 0`
 * @param f - Quantile, `> 0`
 * @returns The denominator degrees of freedom in `[1e-8, 1e10]`, or `NaN` when none gives `p`
 *
 * @example
 * ncfdtridfd(2, 0.5, 1.5, 1.7) // 2.629486475414895
 */
export function ncfdtridfd(dfn: number, p: number, nc: number, f: number): number {
  if (anyNaN('ncfdtridfd', { dfn, p, nc, f })) return NaN;
  if (!(dfn > 0) || !Number.isFinite(dfn) || !(p > 0) || !(p < 1)) return NaN;
  if (nc < 0 || nc > NC_HIGH || !(f > 0) || !Number.isFinite(f)) return NaN;
  return solvePositive((d) => tailGap(noncentralFTails(f, dfn, d, nc), p), 5, DF_LOW, DF_HIGH);
}

/**
 * Inverse of the noncentral F CDF with respect to `dfn` (`scipy.special.ncfdtridfn`). The CDF is not
 * always monotone in `dfn`; of two solutions the function returns the one nearest to 5 on the log scale.
 *
 * @param p - Probability in `(0, 1)`
 * @param dfd - Denominator degrees of freedom, `> 0`
 * @param nc - Noncentrality, `>= 0`
 * @param f - Quantile, `> 0`
 * @returns The numerator degrees of freedom in `[1e-8, 1e10]`, or `NaN` when none gives `p`
 *
 * @example
 * ncfdtridfn(0.5, 3, 1.5, 1.7) // 1.669943084728546
 */
export function ncfdtridfn(p: number, dfd: number, nc: number, f: number): number {
  if (anyNaN('ncfdtridfn', { p, dfd, nc, f })) return NaN;
  if (!(dfd > 0) || !Number.isFinite(dfd) || !(p > 0) || !(p < 1)) return NaN;
  if (nc < 0 || nc > NC_HIGH || !(f > 0) || !Number.isFinite(f)) return NaN;
  return solvePositive((d) => tailGap(noncentralFTails(f, d, dfd, nc), p), 5, DF_LOW, DF_HIGH);
}

/**
 * Inverse of the noncentral F CDF with respect to the noncentrality (`scipy.special.ncfdtrinc`). The
 * CDF decreases as the noncentrality grows, so `NaN` means that `p` exceeds the central CDF.
 *
 * @param dfn - Numerator degrees of freedom, `> 0`
 * @param dfd - Denominator degrees of freedom, `> 0`
 * @param p - Probability in `(0, 1)`
 * @param f - Quantile, `> 0`
 *
 * @example
 * ncfdtrinc(2, 3, 0.5, 1.7) // 1.6015235525758857
 */
export function ncfdtrinc(dfn: number, dfd: number, p: number, f: number): number {
  if (anyNaN('ncfdtrinc', { dfn, dfd, p, f })) return NaN;
  if (!(dfn > 0) || !(dfd > 0) || !Number.isFinite(dfn + dfd)) return NaN;
  if (!(p > 0) || !(p < 1) || !(f > 0) || !Number.isFinite(f)) return NaN;
  const g = (nc: number): number => tailGap(noncentralFTails(f, dfn, dfd, nc), p);
  const central = g(0);
  if (central === 0) return 0;
  if (central < 0) return NaN;
  return solvePositive(g, 5, 1e-300, NC_HIGH);
}

// =============================================================================
// Noncentral t
// =============================================================================

/** Standard normal CDF, accurate in the left tail. */
function phi(x: number): number {
  return 0.5 * erfcScalar(-x * Math.SQRT1_2);
}

/** Positive nodes and weights of the 16-point Gauss–Legendre rule on [-1, 1]. */
const GAUSS_NODES = [
  0.09501250983763744, 0.2816035507792589, 0.45801677765722737, 0.6178762444026438,
  0.755404408355003, 0.8656312023878318, 0.9445750230732326, 0.9894009349916499,
];
const GAUSS_WEIGHTS = [
  0.1894506104550685, 0.18260341504492358, 0.16915651939500254, 0.14959598881657674,
  0.12462897125553388, 0.09515851168249279, 0.062253523938647894, 0.027152459411754096,
];

/**
 * Both tails of the noncentral t distribution, `P(T <= t) = ∫ Φ(t s - nc) g(s) ds` with `s = √(V/df)`,
 * `V ~ χ²(df)`, integrated in `u = ln s` where the density is `∝ exp(df (u - (e^{2u} - 1)/2))`.
 *
 * The composite Gauss–Legendre mesh resolves the width of the density and is graded towards the
 * point `t s = nc` where the normal factor steps, so the cost grows only as `ln |nc|`. Every term of
 * both tails is positive. The density is normalised by its own quadrature, which avoids the
 * cancellation in `ln Γ(df/2)` for a large `df`.
 */
function noncentralTTails(t: number, df: number, nc: number): Tails {
  if (t === Infinity) return { lower: 1, upper: 0 };
  if (t === -Infinity) return { lower: 0, upper: 1 };
  const lnDensity = (u: number): number => df * (u - 0.5 * Math.expm1(2 * u));
  // Below uFlat both the normal factor and e^{2u} are constant to rounding.
  const uFlat = -40 - Math.log(Math.max(1, Math.abs(t)));
  const edge = (from: number, to: number): number => {
    // The point between the mode 0 and `to` where the density falls to e^{-740}.
    if (lnDensity(to) > -740) return to;
    for (let i = 0; i < 60; i++) {
      const mid = 0.5 * (from + to);
      if (lnDensity(mid) > -740) from = mid;
      else to = mid;
    }
    return to;
  };
  const uLow = edge(0, uFlat);
  const uHigh = edge(0, 0.5 * Math.log(1 + 3000 / df) + 1);
  const panel = Math.min(0.5, 2 / Math.sqrt(2 * df));
  const breaks: number[] = [uHigh];
  for (let u = uLow; u < uHigh; u += panel) breaks.push(u);
  if (nc * t > 0) {
    const step = Math.log(nc / t);
    const add = (u: number): void => {
      if (u > uLow && u < uHigh) breaks.push(u);
    };
    add(step);
    for (let d = 1 / (1 + Math.abs(nc)); d < panel; d *= 2) {
      add(step - d);
      add(step + d);
    }
  }
  breaks.sort((a, b) => a - b);
  let lower = 0;
  let upper = 0;
  let mass = 0;
  const accumulate = (u: number, w: number): void => {
    const g = Math.exp(lnDensity(u)) * w;
    const z = t * Math.exp(u) - nc;
    mass += g;
    lower += g * phi(z);
    upper += g * phi(-z);
  };
  for (let i = 1; i < breaks.length; i++) {
    const mid = 0.5 * (breaks[i] + breaks[i - 1]);
    const half = 0.5 * (breaks[i] - breaks[i - 1]);
    if (half <= 0) continue;
    for (let k = 0; k < GAUSS_NODES.length; k++) {
      accumulate(mid - half * GAUSS_NODES[k], half * GAUSS_WEIGHTS[k]);
      accumulate(mid + half * GAUSS_NODES[k], half * GAUSS_WEIGHTS[k]);
    }
  }
  // ∫_{-∞}^{uLow} e^{df (u + 1/2)} du, where the normal factor is Φ(∓nc).
  const rest = Math.exp(lnDensity(uLow)) / df;
  mass += rest;
  return {
    lower: (lower + rest * phi(-nc)) / mass,
    upper: (upper + rest * phi(nc)) / mass,
  };
}

/** Largest `|nc|` of the noncentral t inverses (the cost grows with it). */
const NCT_NC_HIGH = 1e6;

/**
 * Quantile of the noncentral t distribution (`scipy.special.nctdtrit`): the `t` with `P(T <= t) = p`.
 *
 * @param df - Degrees of freedom, `> 0`
 * @param nc - Noncentrality, `|nc| <= 1e6`
 * @param p - Probability in `[0, 1]` (0 gives `-Infinity` and 1 gives `Infinity`)
 *
 * @example
 * nctdtrit(5, 1, 0.5) // 1.0528510409473961
 */
export function nctdtrit(df: number, nc: number, p: number): number {
  if (anyNaN('nctdtrit', { df, nc, p })) return NaN;
  if (!(df > 0) || df > DF_HIGH || Math.abs(nc) > NCT_NC_HIGH || p < 0 || p > 1) return NaN;
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  return solveReal((t) => tailGap(noncentralTTails(t, df, nc), p), nc, 1e300);
}

/**
 * Inverse of the noncentral t CDF with respect to `df` (`scipy.special.nctdtridf`).
 *
 * @param p - Probability in `(0, 1)`
 * @param nc - Noncentrality, `|nc| <= 1e6`
 * @param t - Quantile
 * @returns The degrees of freedom in `[1e-8, 1e10]`, or `NaN` when none gives `p`
 *
 * @example
 * nctdtridf(0.5, 1, 1.1) // 2.7548646518782753
 */
export function nctdtridf(p: number, nc: number, t: number): number {
  if (anyNaN('nctdtridf', { p, nc, t })) return NaN;
  if (!(p > 0) || !(p < 1) || Math.abs(nc) > NCT_NC_HIGH || !Number.isFinite(t)) return NaN;
  return solvePositive((df) => tailGap(noncentralTTails(t, df, nc), p), 5, DF_LOW, DF_HIGH);
}

/**
 * Inverse of the noncentral t CDF with respect to the noncentrality (`scipy.special.nctdtrinc`).
 *
 * @param df - Degrees of freedom, `> 0`
 * @param p - Probability in `(0, 1)`
 * @param t - Quantile
 *
 * @example
 * nctdtrinc(5, 0.5, 1.1) // 1.0446249414794502
 */
export function nctdtrinc(df: number, p: number, t: number): number {
  if (anyNaN('nctdtrinc', { df, p, t })) return NaN;
  if (!(df > 0) || df > DF_HIGH || !(p > 0) || !(p < 1) || !Number.isFinite(t)) return NaN;
  return solveReal((nc) => tailGap(noncentralTTails(t, df, nc), p), t, NCT_NC_HIGH);
}
