import { _lgamma, cxHurwitzZeta, digammaScalar } from '@danielsimonjr/mathts-core/special';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { discreteUniformDist } from '../discrete-uniform.js';
import { withLocScale } from '../family-core/distribution-builder.js';
import { quadGK } from '../family-core/quadrature.js';
import { gammaSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  defineDiscreteFamily,
  openUniform,
  requireFinite,
  requirePositive,
  shapeFromRawMoments,
} from '../parametric-families/family-helper.js';
import { powerDifference } from '../numeric-families/quantile-family.js';

/** `sum_{j >= m} j^-a` for `a > 1`. */
const zetaTail = (a: f64, m: f64): f64 => cxHurwitzZeta({ re: a, im: 0 }, { re: m, im: 0 }).re;

/**
 * Logarithmic series distribution with the mass `-p^k / (k ln(1 - p))` at `k = 1, 2, ...`.
 * SciPy: `logser(p, loc)`; Wolfram: `LogSeriesDistribution[p]`.
 *
 * @param p - Shape in `(0, 1)`
 * @param loc - Integer shift (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * logSeriesDist(0.5).pmf(1); // 0.5 / ln 2
 * ```
 */
export function logSeriesDist(p: number, loc: number = 0): Distribution {
  const fn = 'logSeriesDist';
  _noIgnoredOptions(fn, arguments, 2);
  p = _numberArg(fn, 'p', p);
  loc = _numberArg(fn, 'loc', loc);
  if (!(p > 0 && p < 1)) throw prefixedDomainError(fn, 'p must be in (0, 1)');
  const q = 1 - p;
  const L = -Math.log1p(-p);
  const lp = Math.log(p);
  /** `sum_{j > k} p^j / j` over `L`: the series, or its integral for `p` near 1. */
  const sf = (k: number): f64 => {
    if (p > 0.9) {
      const f = (y: f64): f64 => Math.exp(k * Math.log(-Math.expm1(-y)));
      return quadGK(f, 0, L, { absTol: 0, relTol: 1e-14, maxSubdivisions: 100 }) / L;
    }
    let power = Math.exp((k + 1) * lp);
    let total = 0;
    for (let j = k + 1; j < k + 1000; j++) {
      total += power / j;
      power *= p;
      if (power <= 1e-17 * total) break;
    }
    return total / L;
  };
  // L - p, by its series for a small p.
  let gap = L - p;
  if (p < 0.1) {
    gap = 0;
    for (let k = 40; k >= 2; k--) gap += p ** k / k;
  }
  const raw = [p / q, p / q ** 2, (p * (1 + p)) / q ** 3, (p * (1 + 4 * p + p * p)) / q ** 4];
  const shape = shapeFromRawMoments((n) => raw[n - 1] / L);
  return defineDiscreteFamily(
    {
      support: [1, Infinity],
      logpmf: (k) => k * lp - Math.log(k * L),
      cdf: (k) => 1 - sf(k),
      sf,
      ...shape,
      variance: (p * gap) / (q * L) ** 2,
      mode: 1,
      // Kemp (1981): 1 + floor(ln V / ln(1 - (1 - p)^U)).
      draw: (rng) => {
        const u = -Math.expm1(-L * openUniform(rng));
        return Math.floor(1 + Math.log(openUniform(rng)) / Math.log(u));
      },
    },
    loc
  );
}

/** `ln Gamma(z + d) - ln Gamma(z)` for `d > 0`, without the cancellation for a large `z`. */
function logGammaIncrease(z: f64, d: f64): f64 {
  if (z < 32) return _lgamma(z + d) - _lgamma(z);
  const series = (x: f64): f64 =>
    (1 / 12 - (1 / 360 - (1 / 1260 - 1 / 1680 / x ** 2) / x ** 2) / x ** 2) / x;
  return (z - 0.5) * Math.log1p(d / z) + d * (Math.log(z + d) - 1) + series(z + d) - series(z);
}

/**
 * `sum_{k >= n} h(k)` for a smooth `h` with a power tail, by the Euler-Maclaurin formula; `slope` is
 * `h'(n)`. The first term that is left out is of the relative size `n^-4`.
 */
function tailSum(h: (x: f64) => f64, n: number, slope: f64): f64 {
  const inLog = (u: f64): f64 => {
    const x = Math.exp(u);
    return x === Infinity ? 0 : h(x) * x;
  };
  const quad = { absTol: 0, relTol: 1e-13, maxSubdivisions: 400 };
  return quadGK(inLog, Math.log(n), Infinity, quad) + h(n) / 2 - slope / 12;
}

/** Number of terms that the entropies add one by one. */
const ENTROPY_TERMS = 1000;

/**
 * Waring-Yule distribution on `k = 0, 1, ...`: a geometric number of failures whose success
 * probability has a Beta(`alpha`, `beta`) law, `P(k) = alpha (beta)_k / (alpha + beta)_(k+1)`.
 *
 * Wolfram: `WaringYuleDistribution[alpha, beta]`, and `WaringYuleDistribution[alpha]` for
 * `beta = 1`.
 *
 * @param alpha - Shape > 0; moments of the order `n < alpha` exist
 * @param beta - Shape > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * waringYuleDist(3).pmf(0); // 0.75
 * ```
 */
export function waringYuleDist(alpha: number, beta: number = 1): Distribution {
  const fn = 'waringYuleDist';
  _noIgnoredOptions(fn, arguments, 2);
  alpha = _numberArg(fn, 'alpha', alpha);
  beta = _numberArg(fn, 'beta', beta);
  requirePositive(fn, 'alpha', alpha);
  requirePositive(fn, 'beta', beta);
  const sum = alpha + beta;
  const base = _lgamma(sum) - _lgamma(beta);
  /** `ln((beta)_n / (alpha + beta)_n)`. */
  const logRatio = (n: number): f64 => {
    if (n <= 64) {
      let total = 0;
      for (let i = 0; i < n; i++) total += Math.log1p(-alpha / (sum + i));
      return total;
    }
    return base - logGammaIncrease(beta + n, alpha);
  };
  const logsf = (k: number): f64 => logRatio(k + 1);
  const logpmf = (k: number): f64 => Math.log(alpha / (sum + k)) + logRatio(k);
  /** Factorial moment `E[X (X-1) ... (X-n+1)] = n! (beta)_n / ((alpha-1) ... (alpha-n))`. */
  const factorialMoment = (n: number): f64 => {
    let v = 1;
    for (let i = 0; i < n; i++) v *= ((i + 1) * (beta + i)) / (alpha - 1 - i);
    return v;
  };
  const raw = (n: number): f64 => {
    if (!(n < alpha)) return Infinity;
    const [f1, f2] = [factorialMoment(1), factorialMoment(2)];
    if (n === 1) return f1;
    if (n === 2) return f2 + f1;
    if (n === 3) return factorialMoment(3) + 3 * f2 + f1;
    return factorialMoment(4) + 6 * factorialMoment(3) + 7 * f2 + f1;
  };
  return defineDiscreteFamily({
    support: [0, Infinity],
    logpmf,
    cdf: (k) => -Math.expm1(logsf(k)),
    sf: (k) => Math.exp(logsf(k)),
    logsf,
    ...shapeFromRawMoments(raw),
    variance:
      alpha > 2
        ? (alpha * beta * (sum - 1)) / ((alpha - 1) ** 2 * (alpha - 2))
        : alpha > 1
          ? Infinity
          : NaN,
    mode: 0,
    entropy: () => {
      const h = (k: number): f64 => -logpmf(k) * Math.exp(logpmf(k));
      let total = 0;
      for (let k = 0; k < ENTROPY_TERMS; k++) total += h(k);
      const last = logpmf(ENTROPY_TERMS);
      const slope = digammaScalar(beta + ENTROPY_TERMS) - digammaScalar(sum + ENTROPY_TERMS + 1);
      return total + tailSum(h, ENTROPY_TERMS, -Math.exp(last) * (last + 1) * slope);
    },
    draw: (rng) => {
      const g = gammaSampleRng(alpha, rng);
      const h = gammaSampleRng(beta, rng);
      // The success probability g / (g + h); ln(1 - p) = ln(h / (g + h)).
      return Math.floor(Math.log(openUniform(rng)) / -Math.log1p(g / h));
    },
  });
}

/**
 * Yule-Simon distribution with the mass `alpha B(k, alpha + 1)` at `k = 1, 2, ...`.
 * SciPy: `yulesimon(alpha, loc)`. It is `waringYuleDist(alpha)` shifted by 1.
 *
 * @param alpha - Shape > 0
 * @param loc - Integer shift (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * yuleSimonDist(1).pmf(2); // 1/6
 * ```
 */
export function yuleSimonDist(alpha: number, loc: number = 0): Distribution {
  const fn = 'yuleSimonDist';
  _noIgnoredOptions(fn, arguments, 2);
  alpha = _numberArg(fn, 'alpha', alpha);
  loc = _numberArg(fn, 'loc', loc);
  requirePositive(fn, 'alpha', alpha);
  return withLocScale(waringYuleDist(alpha), loc + 1, 1);
}

/**
 * Zipf (zeta) distribution with the mass `k^-a / zeta(a)` at `k = 1, 2, ...`.
 *
 * SciPy: `zipf(a, loc)`. Wolfram `ZipfDistribution[rho]` has the exponent `rho + 1`, so it is
 * `zipfDist(rho + 1)`; `ZipfDistribution[n, rho]` is `zipfianDist(rho + 1, n)`. The finite law is
 * also `zipfPMF`.
 *
 * @param a - Exponent > 1; moments of the order `n < a - 1` exist
 * @param loc - Integer shift (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * zipfDist(2).pmf(1); // 6 / pi^2
 * ```
 */
export function zipfDist(a: number, loc: number = 0): Distribution {
  const fn = 'zipfDist';
  _noIgnoredOptions(fn, arguments, 2);
  a = _numberArg(fn, 'a', a);
  loc = _numberArg(fn, 'loc', loc);
  if (!(a > 1 && a < Infinity)) throw prefixedDomainError(fn, 'a must be finite and above 1');
  const zeta = zetaTail(a, 1);
  const logZeta = Math.log(zeta);
  const raw = (n: number): f64 => (a - n > 1 ? zetaTail(a - n, 1) / zeta : Infinity);
  const sf = (k: number): f64 => zetaTail(a, k + 1) / zeta;
  return defineDiscreteFamily(
    {
      support: [1, Infinity],
      logpmf: (k) => -a * Math.log(k) - logZeta,
      cdf: (k) => 1 - sf(k),
      sf,
      ...shapeFromRawMoments(raw),
      mode: 1,
      entropy: () => {
        // The mean of a ln k + ln zeta(a); the tail of the sum has a closed-form integral.
        const n = ENTROPY_TERMS;
        let total = 0;
        for (let k = 2; k < n; k++) total += Math.log(k) * k ** -a;
        const [l, b] = [Math.log(n), a - 1];
        const end = n ** -a;
        total += (n * end * (l + 1 / b)) / b + (l * end) / 2 - ((1 - a * l) * end) / n / 12;
        return logZeta + (a * total) / zeta;
      },
      // Devroye's rejection from the continuous power law.
      draw: (rng) => {
        const b = 2 ** (a - 1);
        for (;;) {
          const x = Math.floor(openUniform(rng) ** (-1 / (a - 1)));
          const t = (1 + 1 / x) ** (a - 1);
          if (x < 2 ** 53 && (rng() * x * (t - 1)) / (b - 1) <= t / b) return x;
        }
      },
    },
    loc
  );
}

/** Terms that are added one by one before the Euler-Maclaurin formula takes over. */
const DIRECT_TERMS = 40;

/** `sum_{j = m}^{n} j^-a` for integers `1 <= m`, with a relative error of about 1e-15. */
function powerSum(a: f64, m: number, n: number): f64 {
  if (m > n) return 0;
  const direct = Math.min(n, Math.max(m, DIRECT_TERMS) - 1);
  let total = 0;
  for (let j = m; j <= direct; j++) total += j ** -a;
  const s = direct + 1;
  if (s > n) return total;
  if (n - s < DIRECT_TERMS) {
    for (let j = s; j <= n; j++) total += j ** -a;
    return total;
  }
  // s^(1-a) (e^((1-a) ln(n/s)) - 1) / (1 - a) is the integral.
  const integral = s ** (1 - a) * powerDifference(1 - a, Math.log(n / s));
  const ends = (s ** -a + n ** -a) / 2;
  const d1 = (a * (s ** (-a - 1) - n ** (-a - 1))) / 12;
  const d3 = (a * (a + 1) * (a + 2) * (s ** (-a - 3) - n ** (-a - 3))) / 720;
  const rising5 = a * (a + 1) * (a + 2) * (a + 3) * (a + 4);
  const d5 = (rising5 * (s ** (-a - 5) - n ** (-a - 5))) / 30240;
  const d7 = (rising5 * (a + 5) * (a + 6) * (s ** (-a - 7) - n ** (-a - 7))) / 1209600;
  return total + integral + ends + d1 - d3 + d5 - d7;
}

/**
 * Zipfian distribution: the mass is proportional to `k^-a` at `k = 1 .. n`.
 * SciPy: `zipfian(a, n, loc)`; Wolfram: `ZipfDistribution[n, a - 1]`.
 *
 * @param a - Exponent >= 0; 0 gives the discrete uniform law
 * @param n - Number of points
 * @param loc - Integer shift (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * zipfianDist(1, 3).pmf(1); // 6/11
 * ```
 */
export function zipfianDist(a: number, n: number, loc: number = 0): Distribution {
  const fn = 'zipfianDist';
  _noIgnoredOptions(fn, arguments, 3);
  a = _numberArg(fn, 'a', a);
  n = _numberArg(fn, 'n', n);
  loc = _numberArg(fn, 'loc', loc);
  requireFinite(fn, 'a', a);
  if (!(a >= 0)) throw prefixedDomainError(fn, 'a must not be negative');
  if (!Number.isSafeInteger(n) || n < 1) {
    throw new RangeError(`${fn}: n must be a positive integer (got ${n})`);
  }
  if (a === 0) return withLocScale(discreteUniformDist(1, n), loc, 1);
  const total = powerSum(a, 1, n);
  const logTotal = Math.log(total);
  return defineDiscreteFamily(
    {
      support: [1, n],
      logpmf: (k) => -a * Math.log(k) - logTotal,
      cdf: (k) => powerSum(a, 1, k) / total,
      sf: (k) => powerSum(a, k + 1, n) / total,
      ...shapeFromRawMoments((order) => powerSum(a - order, 1, n) / total),
      mode: 1,
    },
    loc
  );
}
