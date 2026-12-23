/**
 * Bilateral hypergeometric series `pHq` (Mathematica `BilateralHypergeometricPFQ`, DLMF 16.4.16).
 *
 * The sum over all integers is the sum of two one-sided series. On `|z| = 1` their terms decay only
 * like a power `n^-s`. There the tail is summed from the asymptotic expansion of the terms, with
 * Hurwitz zeta values for `z = 1` and with the expansion of `sum z^j f(N + j)` for `z != 1`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxExp,
  cxHurwitzZeta,
  cxInv,
  cxMul,
  cxScale,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { cxArgument, fromCx, isFiniteCx } from '../scalar-or-complex.js';

/** A number or a Complex. */
type Scalar = number | Complex;

const NAME = 'BilateralHypergeometricPFQ';
const ZERO: Cx = { re: 0, im: 0 };
const ONE: Cx = { re: 1, im: 0 };
/** Number of terms of the expansion in `1 / n`. */
const ORDER = 14;
/** `B_0 ... B_15`. */
const BERNOULLI = [
  1,
  -1 / 2,
  1 / 6,
  0,
  -1 / 30,
  0,
  1 / 42,
  0,
  -1 / 30,
  0,
  5 / 66,
  0,
  -691 / 2730,
  0,
  7 / 6,
  0,
];

/** `m` when `v = -m` for an integer `m >= 0`, else Infinity. */
function terminationIndex(v: Cx): number {
  return v.im === 0 && Number.isInteger(v.re) && v.re <= 0 ? -v.re : Infinity;
}

/** Bernoulli polynomial `B_k(x)`. */
function bernoulliPolynomial(k: number, x: Cx): Cx {
  let sum = ZERO;
  let binomial = 1;
  for (let j = 0; j <= k; j++) {
    sum = cxAdd(cxMul(sum, x), { re: binomial * BERNOULLI[j], im: 0 });
    binomial = (binomial * (k - j)) / (j + 1);
  }
  return sum;
}

/** The sum of `s = sum b - sum a`. */
function excess(as: readonly Cx[], bs: readonly Cx[]): Cx {
  const total = (values: readonly Cx[]): Cx => values.reduce(cxAdd, ZERO);
  return cxSub(total(bs), total(as));
}

/**
 * `sum_{n >= N} t_n / t_N` for `t_n ~ C z^n n^-s exp(d_1 / n + d_2 / n^2 + ...)`, where the `d_k`
 * come from the Stirling series of `Gamma(n + a) / Gamma(n + b)` (DLMF 5.11.8).
 */
function tail(as: readonly Cx[], bs: readonly Cx[], z: Cx, N: number): Cx {
  const s = excess(as, bs);
  const d: Cx[] = [ZERO];
  for (let k = 1; k <= ORDER; k++) {
    const sum = (values: readonly Cx[]): Cx =>
      values.map((v) => bernoulliPolynomial(k + 1, v)).reduce(cxAdd, ZERO);
    d.push(cxScale(cxSub(sum(as), sum(bs)), (k % 2 === 1 ? 1 : -1) / (k * (k + 1))));
  }
  // e_k: the coefficients of exp(sum d_k n^-k)
  const e: Cx[] = [ONE];
  for (let k = 1; k <= ORDER; k++) {
    let sum = ZERO;
    for (let j = 1; j <= k; j++) sum = cxAdd(sum, cxScale(cxMul(d[j], e[k - j]), j / k));
    e.push(sum);
  }
  // Everything relative to N^-s: sum_j z^j (1 + j / N)^(-s-k) N^-k
  const geometric = powerSums(z);
  let total = ZERO;
  let reference = ZERO;
  for (let k = 0; k <= ORDER; k++) {
    const p = cxAdd(s, { re: k, im: 0 });
    const weight = cxScale(e[k], Math.pow(N, -k));
    reference = cxAdd(reference, weight);
    let part: Cx;
    if (geometric) {
      // f(N + j) = sum_m binom(-p, m) (j / N)^m
      part = ZERO;
      let coefficient = ONE;
      let quiet = 0;
      for (const [m, sum] of geometric.entries()) {
        const term = cxMul(coefficient, sum);
        // Li_{-m}(-1) = 0 for an even m, so one small term does not end the sum.
        quiet = cxAbs(term) < 1e-18 ? quiet + 1 : 0;
        if (quiet === 3) break;
        part = cxAdd(part, term);
        coefficient = cxScale(cxMul(coefficient, cxAdd(p, { re: m, im: 0 })), -1 / ((m + 1) * N));
      }
    } else {
      const power = cxExp(cxScale(p, Math.log(N)));
      part = cxMul(cxHurwitzZeta(p, { re: N, im: 0 }), power);
    }
    total = cxAdd(total, cxMul(weight, part));
  }
  return cxDiv(total, reference);
}

/** The regularized sums `sum_j j^m z^j = Li_{-m}(z)`, or undefined for `z = 1`. */
function powerSums(z: Cx): Cx[] | undefined {
  const gap = cxSub(ONE, z);
  if (cxAbs(gap) === 0) return undefined;
  const factor = cxDiv(z, gap);
  const sums = [cxInv(gap)];
  for (let m = 1; m <= 24; m++) {
    let sum = ZERO;
    let binomial = 1;
    for (let i = 0; i < m; i++) {
      sum = cxAdd(sum, cxScale(sums[i], binomial));
      binomial = (binomial * (m - i)) / (i + 1);
    }
    sums.push(cxMul(factor, sum));
  }
  return sums;
}

/** `sum_{n >= 0} prod (a)_n / prod (b)_n z^n`; the leading `n!` of `pFq` is not there. */
function oneSided(as: readonly Cx[], bs: readonly Cx[], z: Cx, side: string): Cx {
  const end = Math.min(Infinity, ...as.map(terminationIndex));
  const pole = Math.min(Infinity, ...bs.map(terminationIndex));
  if (pole <= end && pole !== Infinity) {
    throw new RangeError(`${NAME}: a term of the ${side} part is infinite for these parameters`);
  }
  const size = cxAbs(z);
  const difference = as.length - bs.length;
  const unitCircle = difference === 0 && Math.abs(size - 1) <= 4e-16;
  let stop = end;
  if (end === Infinity) {
    if (difference > 0 || (difference === 0 && size > 1 && !unitCircle)) {
      throw new RangeError(`${NAME}: the ${side} part of the series diverges`);
    }
    if (unitCircle) {
      const atOne = cxAbs(cxSub(z, ONE));
      if (!(excess(as, bs).re > (atOne === 0 ? 1 : 0))) {
        throw new RangeError(`${NAME}: the ${side} part of the series diverges`);
      }
      const largest = Math.max(0, ...as.map(cxAbs), ...bs.map(cxAbs));
      stop = Math.ceil(30 + 8 * largest + (atOne === 0 ? 0 : 60 / atOne));
      if (stop > 5e6) throw new RangeError(`${NAME}: z is too close to 1`);
    }
  }
  let term = ONE;
  let sum = ZERO;
  for (let n = 0; n < stop; n++) {
    sum = cxAdd(sum, term);
    if (stop === Infinity && n > 20 && cxAbs(term) < 1e-17 * (1 - Math.min(size, 0.5))) {
      // Past the largest parameter the terms fall at least like size^n.
      const ratio = difference === 0 ? size : 0.5;
      if (cxAbs(term) <= 1e-17 * (1 - ratio) * cxAbs(sum)) return sum;
    }
    if (n > 5e6) throw new RangeError(`${NAME}: the series converges too slowly`);
    let ratio = z;
    const at = (v: Cx): Cx => ({ re: v.re + n, im: v.im });
    for (let i = 0; i < Math.max(as.length, bs.length); i++) {
      if (i < as.length) ratio = cxMul(ratio, at(as[i]));
      if (i < bs.length) ratio = cxDiv(ratio, at(bs[i]));
    }
    term = cxMul(term, ratio);
  }
  if (end !== Infinity) return cxAdd(sum, term);
  return cxAdd(sum, cxMul(term, tail(as, bs, z, stop)));
}

/**
 * Bilateral hypergeometric series
 * `pHq(a_1..a_p; b_1..b_q; z) = sum_{n=-inf}^{inf} prod (a_i)_n / prod (b_j)_n z^n` (Mathematica
 * `BilateralHypergeometricPFQ[{a}, {b}, z]`).
 *
 * The series converges for `p = q` and `|z| = 1`, with `Re(sum b - sum a) > 1` for `z = 1` and
 * `> 0` for the other points of the circle. For other arguments one of its two halves has to
 * terminate: the one to `+inf` for an `a_i = 0, -1, ...`, the one to `-inf` for a
 * `b_j = 1, 2, ...`.
 *
 * @param a - Upper parameters, real or complex
 * @param b - Lower parameters, real or complex
 * @param z - Argument, real or complex, not 0
 * @returns A number for real arguments, else a Complex
 * @throws RangeError where the series diverges or a term is infinite
 *
 * @example
 * // Dougall: Gamma(c) Gamma(d) Gamma(1-a) Gamma(1-b) Gamma(c+d-a-b-1)
 * //          / (Gamma(c-a) Gamma(c-b) Gamma(d-a) Gamma(d-b))
 * BilateralHypergeometricPFQ([0.2, 0.3], [1.5, 1.7], 1)
 */
export function BilateralHypergeometricPFQ(
  a: readonly number[],
  b: readonly number[],
  z: number
): number;
export function BilateralHypergeometricPFQ(
  a: readonly Scalar[],
  b: readonly Scalar[],
  z: Scalar
): Scalar;
export function BilateralHypergeometricPFQ(
  a: readonly Scalar[],
  b: readonly Scalar[],
  z: Scalar
): Scalar {
  if (!Array.isArray(a) || !Array.isArray(b)) {
    throw new TypeError(`${NAME}: the parameters must be arrays`);
  }
  const as = a.map((v, i) => cxArgument(NAME, `a[${i}]`, v));
  const bs = b.map((v, i) => cxArgument(NAME, `b[${i}]`, v));
  const point = cxArgument(NAME, 'z', z);
  if (![...as, ...bs, point].every(isFiniteCx)) {
    throw new RangeError(`${NAME}: the arguments must be finite`);
  }
  if (cxAbs(point) === 0) throw new RangeError(`${NAME}: z must not be 0`);
  // The terms with n < 0: (a)_-m = (-1)^m / (1 - a)_m
  const reflect = (v: Cx): Cx => ({ re: 1 - v.re, im: 0 - v.im });
  const inverse = cxScale(cxInv(point), (as.length - bs.length) % 2 === 0 ? 1 : -1);
  const right = oneSided(as, bs, point, 'right');
  const left = oneSided(bs.map(reflect), as.map(reflect), inverse, 'left');
  const real = [...a, ...b, z].every((v) => typeof v === 'number');
  return fromCx(cxSub(cxAdd(right, left), ONE), real);
}
