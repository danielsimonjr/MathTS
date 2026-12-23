/**
 * Complemented distribution functions and inverses with respect to a distribution PARAMETER,
 * with the argument order of `scipy.special` (cdflib / Cephes names):
 *
 * | Function | Solves for | Equation |
 * |---|---|---|
 * | `bdtri(k, n, y)` | `p` | `bdtr(k, n, p) = y` |
 * | `bdtrik(y, n, p)` | `k` (continuous) | `I_{1-p}(n - k, k + 1) = y` |
 * | `bdtrin(k, y, p)` | `n` (continuous) | `I_{1-p}(n - k, k + 1) = y` |
 * | `btdtria(p, b, x)` | `a` | `I_x(a, b) = p` |
 * | `btdtrib(a, p, x)` | `b` | `I_x(a, b) = p` |
 * | `chdtriv(p, x)` | `v` | `P(v/2, x/2) = p` |
 * | `chndtridf(x, p, nc)` | `df` | noncentral chi-squared CDF `= p` |
 * | `chndtrinc(x, df, p)` | `nc` | noncentral chi-squared CDF `= p` |
 * | `chndtrix(p, df, nc)` | `x` | noncentral chi-squared CDF `= p` |
 * | `fdtridfd(dfn, p, x)` | `dfd` | F CDF `= p` |
 * | `gdtria(p, b, x)` | `a` (rate) | `P(b, a x) = p` |
 * | `gdtrib(a, p, x)` | `b` (shape) | `P(b, a x) = p` |
 *
 * A probability outside `[0, 1]`, an invalid fixed parameter, NaN input, and an equation without
 * a solution give NaN. (SciPy's cdflib returns the edge of its search interval, such as `1e100`,
 * for some equations without a solution.)
 *
 * @packageDocumentation
 */
import { betaTail, lgammaScalar, poissonMassNearMode } from '@danielsimonjr/mathts-core/special';
import { gammaTail } from './gamma-tail.js';
import { realUfunc } from './real-ufunc.js';
import { betaincinvScalar } from './scipy-special-aliases.js';

const EPS = Number.EPSILON;

function isProbability(p: number): boolean {
  return p >= 0 && p <= 1;
}

/**
 * Brent's root finder on a bracket with a sign change; the interval shrinks to about 2 ulp.
 */
function brentBracketed(
  f: (t: number) => number,
  a0: number,
  b0: number,
  fa0: number,
  fb0: number
): number {
  let [a, b, fa, fb] = [a0, b0, fa0, fb0];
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
    const tol = 2 * EPS * Math.abs(b);
    const m = 0.5 * (c - b);
    if (Math.abs(m) <= tol || fb === 0) return b;
    if (Math.abs(e) >= tol && Math.abs(fa) > Math.abs(fb)) {
      const s = fb / fa;
      let p: number;
      let q: number;
      if (a === c) {
        p = 2 * m * s;
        q = 1 - s;
      } else {
        const r1 = fa / fc;
        const r2 = fb / fc;
        p = s * (2 * m * r1 * (r1 - r2) - (b - a) * (r2 - 1));
        q = (r1 - 1) * (r2 - 1) * (s - 1);
      }
      if (p > 0) q = -q;
      else p = -p;
      if (2 * p < Math.min(3 * m * q - Math.abs(tol * q), Math.abs(e * q))) {
        e = d;
        d = p / q;
      } else {
        d = m;
        e = m;
      }
    } else {
      d = m;
      e = m;
    }
    a = b;
    fa = fb;
    b += Math.abs(d) > tol ? d : m > 0 ? tol : -tol;
    fb = f(b);
  }
  return b;
}

/** Halve the logarithmic width of a positive bracket down to a factor of 2, then use Brent. */
function refineBracket(
  f: (t: number) => number,
  t0: number,
  t1: number,
  f0: number,
  f1: number
): number {
  let [a, b, fa, fb] = [t0, t1, f0, f1];
  while (Math.max(a, b) > 2 * Math.min(a, b)) {
    const middle = Math.sqrt(a) * Math.sqrt(b);
    const fMiddle = f(middle);
    if (fMiddle === 0) return middle;
    if (Number.isNaN(fMiddle)) return NaN;
    if (fMiddle > 0 === fa > 0) [a, fa] = [middle, fMiddle];
    else [b, fb] = [middle, fMiddle];
  }
  return brentBracketed(f, a, b, fa, fb);
}

/**
 * Solve `f(t) = 0` for `t > 0`: walk out from `start` in geometric steps until the sign changes
 * (toward the side that lowers |f|), then refine with Brent's method.
 * Returns NaN when `[1e-300, 1e300]` holds no sign change.
 */
function solvePositive(f: (t: number) => number, start: number): number {
  const f0 = f(start);
  if (f0 === 0) return start;
  if (Number.isNaN(f0)) return NaN;
  const rising = Math.abs(f(start * 1.5)) < Math.abs(f0);
  for (const direction of rising ? [1, -1] : [-1, 1]) {
    let previous = start;
    let fPrevious = f0;
    let factor = 1.5;
    for (;;) {
      const next = direction === 1 ? previous * factor : previous / factor;
      if (!(next < 1e300 && next > 1e-300)) break;
      const fNext = f(next);
      if (fNext === 0) return next;
      if (Number.isNaN(fNext)) break;
      if (fNext > 0 !== f0 > 0) return refineBracket(f, previous, next, fPrevious, fNext);
      previous = next;
      fPrevious = fNext;
      factor = Math.min(factor * factor, 100);
    }
  }
  return NaN;
}

/** `log(p / q)`, finite for `p = 0` or `q = 0`. */
function logRatio(p: number, q: number): number {
  return Math.log(Math.max(p, Number.MIN_VALUE)) - Math.log(Math.max(q, Number.MIN_VALUE));
}

/**
 * Build the residual `log(lower / p)`, read from the smaller tail so that a `p` near 0 or near 1
 * does not lose its digits. The logarithm keeps Brent's method fast for a far tail, where the
 * probability runs over hundreds of orders of magnitude in the bracket.
 */
function tailResidual(
  p: number,
  lower: (t: number) => number,
  upper: (t: number) => number
): (t: number) => number {
  if (p <= 0.5) return (t) => logRatio(lower(t), p);
  const q = 1 - p;
  return (t) => logRatio(q, upper(t));
}

// =============================================================================
// Binomial
// =============================================================================

/**
 * Binomial survival function `P(X > floor(k)) = I_p(floor(k) + 1, n - floor(k))` for
 * `X ~ Binomial(n, p)` (`scipy.special.bdtrc(k, n, p)`).
 *
 * `k < 0` gives 1 and `k = n` gives 0; NaN for `p` outside `[0, 1]` or `n < floor(k)`.
 *
 * @example
 * bdtrc(1, 5, 0.3) // 0.47178
 */
export const bdtrc = /* @__PURE__ */ realUfunc(
  'bdtrc',
  (k: number, n: number, p: number): number => {
    const fk = Math.floor(k);
    if (!isProbability(p) || Number.isNaN(fk) || !Number.isFinite(n) || n < fk) return NaN;
    if (fk < 0) return 1;
    if (fk === n) return 0;
    if (p === 0 || p === 1) return p;
    return betaTail(fk + 1, n - fk, p, 1 - p);
  }
);

/**
 * Inverse of the complemented regularized incomplete beta function: the `x` with
 * `betaincc(a, b, x) = 1 - I_x(a, b) = y` (`scipy.special.betainccinv(a, b, y)`).
 *
 * Keeps full relative precision for a result near 0, where `1 - betaincinv(b, a, y)` does not.
 *
 * @example
 * betainccinv(2, 3, 0.25) // 0.5437...
 */
export const betainccinv = /* @__PURE__ */ realUfunc(
  'betainccinv',
  (a: number, b: number, y: number): number => {
    if (!isProbability(y) || !(a > 0) || !(b > 0)) return NaN;
    if (Math.max(a, b) > 1000 && y > 0 && y < 1 && Number.isFinite(a + b)) {
      // Solve for the odds t = x / (1 - x), which keep the digits of x and of 1 - x.
      const residual =
        y <= 0.5
          ? (t: number): number => logRatio(y, betaTail(b, a, 1 / (1 + t), t / (1 + t)))
          : (t: number): number => logRatio(betaTail(a, b, t / (1 + t), 1 / (1 + t)), 1 - y);
      const odds = solvePositive(residual, a / b);
      return odds / (1 + odds);
    }
    const complement = betaincinvScalar(b, a, y);
    return complement < 0.5 ? 1 - complement : betaincinvScalar(a, b, 1 - y);
  }
);

/**
 * Inverse of `bdtr(k, n, p) = y` with respect to the success probability `p`
 * (`scipy.special.bdtri(k, n, y)`); `k` is rounded down to an integer.
 *
 * @example
 * bdtri(1, 5, 0.3) // 0.4220082074086322
 */
export const bdtri = /* @__PURE__ */ realUfunc(
  'bdtri',
  (k: number, n: number, y: number): number => {
    const fk = Math.floor(k);
    if (!isProbability(y) || !(fk >= 0) || !Number.isFinite(n) || n <= fk) return NaN;
    if (fk === 0) return -Math.expm1(Math.log(y) / n);
    return betainccinv(fk + 1, n - fk, y);
  }
);

/** Residual of the binomial CDF, continuous in `k` and `n`, against the target `y`. */
function binomialResidual(
  y: number,
  p: number,
  k: (t: number) => number,
  n: (t: number) => number
): (t: number) => number {
  return tailResidual(
    y,
    (t) => betaTail(n(t) - k(t), k(t) + 1, 1 - p, p),
    (t) => betaTail(k(t) + 1, n(t) - k(t), p, 1 - p)
  );
}

/**
 * Inverse of the binomial CDF with respect to the number of successes `k`, with `k` continuous
 * in `[0, n]` (`scipy.special.bdtrik(y, n, p)`). A `y` at or below `P(X <= 0)` gives 0.
 *
 * @example
 * bdtrik(0.3, 5, 0.3) // 0.39869475...
 */
export const bdtrik = /* @__PURE__ */ realUfunc(
  'bdtrik',
  (y: number, n: number, p: number): number => {
    if (!isProbability(y) || !isProbability(p) || !(n > 0) || !Number.isFinite(n)) return NaN;
    if (p === 0) return 0;
    if (y === 1 || p === 1) return n;
    const f = binomialResidual(
      y,
      p,
      (k) => k,
      () => n
    );
    const atZero = f(0);
    if (atZero >= 0) return 0;
    // At k = n the CDF is 1, so the residual is positive.
    return brentBracketed(f, 0, n, atZero, y <= 0.5 ? -Math.log(y) : 1);
  }
);

/**
 * Inverse of the binomial CDF with respect to the number of trials `n`, with `n >= k` continuous
 * (`scipy.special.bdtrin(k, y, p)`). `y = 1` gives `k`, and `y = 0` gives Infinity.
 *
 * @example
 * bdtrin(1, 0.3, 0.3) // 7.371774...
 */
export const bdtrin = /* @__PURE__ */ realUfunc(
  'bdtrin',
  (k: number, y: number, p: number): number => {
    if (!isProbability(y) || !(p > 0 && p <= 1) || !(k >= 0) || !Number.isFinite(k)) return NaN;
    if (y === 1) return k;
    if (y === 0) return Infinity;
    if (p === 1) return NaN;
    const failures = solvePositive(
      binomialResidual(
        y,
        p,
        () => k,
        (t) => k + t
      ),
      (k + 1) / p
    );
    return k + failures;
  }
);

// =============================================================================
// Beta
// =============================================================================

/** Residual of `I_x(a, b) = p`, read from the smaller tail. */
function betaResidual(
  p: number,
  x: number,
  a: (t: number) => number,
  b: (t: number) => number
): (t: number) => number {
  return tailResidual(
    p,
    (t) => betaTail(a(t), b(t), x, 1 - x),
    (t) => betaTail(b(t), a(t), 1 - x, x)
  );
}

/**
 * Inverse of the beta CDF with respect to `a`: the `a > 0` with `I_x(a, b) = p`
 * (`scipy.special.btdtria(p, b, x)`). `p = 0` gives Infinity, and `p = 1` gives 0.
 *
 * @example
 * btdtria(0.3, 2, 0.5) // 3.0825054517...
 */
export const btdtria = /* @__PURE__ */ realUfunc(
  'btdtria',
  (p: number, b: number, x: number): number => {
    if (!isProbability(p) || !(b > 0) || !Number.isFinite(b) || !(x > 0 && x < 1)) return NaN;
    if (p === 0) return Infinity;
    if (p === 1) return 0;
    return solvePositive(
      betaResidual(
        p,
        x,
        (a) => a,
        () => b
      ),
      b
    );
  }
);

/**
 * Inverse of the beta CDF with respect to `b`: the `b > 0` with `I_x(a, b) = p`
 * (`scipy.special.btdtrib(a, p, x)`). `p = 0` gives 0, and `p = 1` gives Infinity.
 *
 * @example
 * btdtrib(2, 0.3, 0.5) // 1.186583751...
 */
export const btdtrib = /* @__PURE__ */ realUfunc(
  'btdtrib',
  (a: number, p: number, x: number): number => {
    if (!isProbability(p) || !(a > 0) || !Number.isFinite(a) || !(x > 0 && x < 1)) return NaN;
    if (p === 0) return 0;
    if (p === 1) return Infinity;
    return solvePositive(
      betaResidual(
        p,
        x,
        () => a,
        (b) => b
      ),
      a
    );
  }
);

// =============================================================================
// Gamma and chi-squared
// =============================================================================

/** The shape `s > 0` with `P(s, z) = p` (`P` falls as `s` grows). */
function gammaShape(p: number, z: number): number {
  if (p === 0) return Infinity;
  if (p === 1) return 0;
  return solvePositive(
    tailResidual(
      p,
      (s) => gammaTail(s, z, false),
      (s) => gammaTail(s, z, true)
    ),
    z
  );
}

/**
 * Inverse of the chi-squared CDF with respect to the degrees of freedom `v`: the `v > 0` with
 * `P(X <= x) = p` (`scipy.special.chdtriv(p, x)`). `p = 0` gives Infinity, and `p = 1` gives 0.
 *
 * @example
 * chdtriv(0.3, 2) // 3.7524614...
 */
export const chdtriv = /* @__PURE__ */ realUfunc('chdtriv', (p: number, x: number): number => {
  if (!isProbability(p) || !(x > 0) || !Number.isFinite(x)) return NaN;
  return 2 * gammaShape(p, x / 2);
});

/**
 * Gamma survival function with rate `a` and shape `b`: `gdtrc(a, b, x) = Q(b, a x)`
 * (`scipy.special.gdtrc(a, b, x)`). Computed in the upper tail, not as `1 - gdtr`.
 *
 * @example
 * gdtrc(1, 2, 3) // 4 e^-3 = 0.19914827...
 */
export const gdtrc = /* @__PURE__ */ realUfunc(
  'gdtrc',
  (a: number, b: number, x: number): number => {
    if (!(a >= 0) || !(b >= 0) || !(x >= 0)) return NaN;
    const z = a * x;
    if (b === 0) return z > 0 ? 0 : NaN;
    if (z === 0) return 1;
    if (z === Infinity) return 0;
    return gammaTail(b, z, true);
  }
);

/**
 * Inverse of the gamma CDF with respect to the rate `a`: the `a` with `gdtr(a, b, x) = p`
 * (`scipy.special.gdtria(p, b, x)`). `p = 0` gives 0, and `p = 1` gives Infinity.
 *
 * @example
 * gdtria(0.3, 2, 3) // 0.36578307...
 */
export const gdtria = /* @__PURE__ */ realUfunc(
  'gdtria',
  (p: number, b: number, x: number): number => {
    if (!isProbability(p) || !(b > 0) || !Number.isFinite(b) || !(x > 0) || !Number.isFinite(x)) {
      return NaN;
    }
    if (p === 0) return 0;
    if (p === 1) return Infinity;
    // P(b, z) = z^b / Gamma(b + 1) (1 + O(z)) near z = 0
    const small = Math.exp((Math.log(p) + lgammaScalar(b + 1)) / b);
    if (small < 1e-17) return small / x;
    const residual = tailResidual(
      p,
      (z) => gammaTail(b, z, false),
      (z) => gammaTail(b, z, true)
    );
    return solvePositive(residual, b) / x;
  }
);

/**
 * Inverse of the gamma CDF with respect to the shape `b`: the `b` with `gdtr(a, b, x) = p`
 * (`scipy.special.gdtrib(a, p, x)`). `p = 0` gives Infinity; `p = 1` and `x = 0` give 0.
 *
 * @example
 * gdtrib(1, 0.3, 3) // 4.273515322...
 */
export const gdtrib = /* @__PURE__ */ realUfunc(
  'gdtrib',
  (a: number, p: number, x: number): number => {
    if (!isProbability(p) || !(a > 0) || !(x >= 0) || !Number.isFinite(a * x)) return NaN;
    if (x === 0) return 0;
    return gammaShape(p, a * x);
  }
);

// =============================================================================
// Noncentral chi-squared
// =============================================================================

/** Above this noncentrality the Poisson sum has too many terms; the tail is then NaN. */
const MAX_NONCENTRALITY = 1e10;

/**
 * Lower and upper tail of the noncentral chi-squared distribution as a Poisson mixture of central
 * ones. The sum starts at the mode of the Poisson weights and runs both ways until a weight falls
 * below 1e-18 of the sum: in a far tail the products grow away from the mode, although the weights
 * fall. A large `nc` needs about `12 sqrt(nc)` terms, or `50 sqrt(nc)` in a far tail. NaN for an `nc` above
 * `MAX_NONCENTRALITY`.
 */
function noncentralChi2Tail(x: number, df: number, nc: number, upper: boolean): number {
  if (nc > MAX_NONCENTRALITY) return NaN;
  if (x <= 0) return upper ? 1 : 0;
  const central = (j: number): number =>
    df + 2 * j === 0 ? (upper ? 0 : 1) : gammaTail(df / 2 + j, x / 2, upper);
  if (nc === 0) return central(0);
  const rate = nc / 2;
  const mode = Math.floor(rate);
  const w0 = poissonMassNearMode(mode, rate);
  let sum = w0 * central(mode);
  let w = w0;
  for (let j = mode + 1; w > 1e-18 * sum; j++) {
    w *= rate / j;
    sum += w * central(j);
  }
  w = w0;
  for (let j = mode; j > 0 && w > 1e-18 * sum; j--) {
    w *= j / rate;
    sum += w * central(j - 1);
  }
  return sum;
}

/** Residual of the noncentral chi-squared CDF against `p`, read from the smaller tail. */
function noncentralChi2Residual(
  p: number,
  args: (t: number) => readonly [x: number, df: number, nc: number]
): (t: number) => number {
  return tailResidual(
    p,
    (t) => noncentralChi2Tail(...args(t), false),
    (t) => noncentralChi2Tail(...args(t), true)
  );
}

/**
 * Inverse of the noncentral chi-squared CDF with respect to `x`
 * (`scipy.special.chndtrix(p, df, nc)`). `p = 1` gives Infinity. `nc` can be at
 * most 1e10 (NaN above).
 *
 * @example
 * chndtrix(0.3, 2, 1) // 1.1440323...
 */
export const chndtrix = /* @__PURE__ */ realUfunc(
  'chndtrix',
  (p: number, df: number, nc: number): number => {
    if (!isProbability(p) || !(df > 0) || !(nc >= 0) || !Number.isFinite(df + nc)) return NaN;
    if (p === 0) return 0;
    if (p === 1) return Infinity;
    return solvePositive(
      noncentralChi2Residual(p, (x) => [x, df, nc]),
      df + nc
    );
  }
);

/**
 * Inverse of the noncentral chi-squared CDF with respect to the degrees of freedom
 * (`scipy.special.chndtridf(x, p, nc)`). `p = 0` gives Infinity. `nc` can be at
 * most 1e10 (NaN above). NaN when `p` is at or above the
 * CDF at `df = 0`, because then no `df` solves the equation.
 *
 * @example
 * chndtridf(3, 0.3, 1) // 4.25622356...
 */
export const chndtridf = /* @__PURE__ */ realUfunc(
  'chndtridf',
  (x: number, p: number, nc: number): number => {
    if (!isProbability(p) || !(x > 0) || !(nc >= 0) || !Number.isFinite(x + nc)) return NaN;
    if (p === 0) return Infinity;
    if (p >= noncentralChi2Tail(x, 0, nc, false)) return NaN;
    return solvePositive(
      noncentralChi2Residual(p, (df) => [x, df, nc]),
      x
    );
  }
);

/**
 * Inverse of the noncentral chi-squared CDF with respect to the noncentrality
 * (`scipy.special.chndtrinc(x, df, p)`). `p = 0` gives Infinity, and `p` equal to the central CDF
 * gives 0. NaN when `p` is above the central CDF, because then no `nc >= 0` solves the equation.
 *
 * @example
 * chndtrinc(3, 2, 0.3) // 3.87770850...
 */
export const chndtrinc = /* @__PURE__ */ realUfunc(
  'chndtrinc',
  (x: number, df: number, p: number): number => {
    if (!isProbability(p) || !(x > 0) || !(df > 0) || !Number.isFinite(x + df)) return NaN;
    if (p === 0) return Infinity;
    const atZero = noncentralChi2Tail(x, df, 0, false);
    if (p === atZero) return 0;
    if (p > atZero) return NaN;
    return solvePositive(
      noncentralChi2Residual(p, (nc) => [x, df, nc]),
      x
    );
  }
);

// =============================================================================
// Fisher F
// =============================================================================

/**
 * Inverse of the F CDF with respect to the denominator degrees of freedom: the `dfd` with
 * `fCDF(x, dfn, dfd) = p` (`scipy.special.fdtridfd(dfn, p, x)`). `p = 0` gives 0. NaN when no
 * `dfd` reaches `p` (the CDF stays below its limit for `dfd` to infinity). The CDF is not monotone
 * in `dfd`, so two values can give the same `p`; the result is then one of them.
 *
 * @example
 * fdtridfd(3, 0.5, 1.2) // 1.75036010...
 */
export const fdtridfd = /* @__PURE__ */ realUfunc(
  'fdtridfd',
  (dfn: number, p: number, x: number): number => {
    if (!isProbability(p) || !(dfn > 0) || !(x > 0) || !Number.isFinite(dfn + x)) return NaN;
    if (p === 0) return 0;
    if (p >= 1) return NaN;
    // I_y(dfn/2, dfd/2) with y = dfn x / (dfn x + dfd); its limit for a large dfd is a gamma CDF.
    const tail =
      (upper: boolean) =>
      (d: number): number => {
        const t = dfn * x;
        if (d > 1e10) return gammaTail(dfn / 2, t / 2, upper);
        const y = t / (t + d);
        const yc = d / (t + d);
        return upper ? betaTail(d / 2, dfn / 2, yc, y) : betaTail(dfn / 2, d / 2, y, yc);
      };
    const cdf = tailResidual(p, tail(false), tail(true));
    return solvePositive(cdf, 1);
  }
);
