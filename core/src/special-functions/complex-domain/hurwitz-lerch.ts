/**
 * The Hurwitz and Riemann zeta functions and the Lerch transcendent
 * `Phi(z, s, a) = sum z^k / (a + k)^s` for complex arguments (DLMF 25.11 and 25.14).
 *
 * They share a file because each needs the other: the reflection of `zeta(s, a)` to `Re(s) > 1` is
 * a sum of two values of `Phi` on the unit circle, and Lerch's transformation of `Phi(z, s, 1)`
 * is a sum of two Hurwitz zeta functions.
 *
 * @packageDocumentation
 */

import {
  type Cx,
  cxAbs,
  cxAdd,
  cxDiv,
  cxExp,
  cxInv,
  cxIsFinite,
  cxIsNaN,
  cxLgamma,
  cxLogCutAbove,
  cxMul,
  cxNeg,
  cxPow,
  cxRgamma,
  cxScale,
  cxSinPi,
  cxSub,
} from './cx.js';

const TWO_PI = 2 * Math.PI;
const ZERO: Cx = { re: 0, im: 0 };
const ONE: Cx = { re: 1, im: 0 };
const NOT_A_NUMBER: Cx = { re: NaN, im: NaN };

/** Terms smaller than this part of a sum do not change it. */
const NEGLIGIBLE = 1e-17;

/** Largest number of unit steps in `a`; an argument that needs more gives NaN. */
const MAX_STEPS = 10_000_000;

/** A direct sum that loses more than this factor to cancellation is computed another way. */
const MAX_LOSS = 60;

/** `B_(2j) / (2j)!` for `j = 1, 2, ...`, the coefficients of the Euler-Maclaurin formula. */
const EULER_MACLAURIN: readonly number[] = [
  0.08333333333333333, -0.001388888888888889, 3.306878306878307e-5, -8.267195767195768e-7,
  2.08767569878681e-8, -5.284190138687493e-10, 1.3382536530684679e-11, -3.3896802963225827e-13,
  8.586062056277845e-15, -2.174868698558062e-16, 5.5090028283602295e-18, -1.3954464685812522e-19,
  3.534707039629467e-21, -8.953517427037546e-23, 2.267952452337683e-24, -5.744790668872202e-26,
  1.455172475614865e-27, -3.6859949406653103e-29, 9.336734257095045e-31, -2.36502241570063e-32,
  5.990671762482134e-34, -1.5174548844682903e-35, 3.843758125454189e-37, -9.736353072646691e-39,
];

/** A value and the factor by which the largest part of its sum exceeds it. */
interface Estimate {
  value: Cx;
  loss: number;
}

function minusOne(s: Cx): Cx {
  return { re: s.re - 1, im: s.im };
}

/** Whether `a` is 0, -1, -2, ..., where a term of the sums has a pole or a zero. */
function isPoleOfTerms(a: Cx): boolean {
  return Math.abs(a.im) < 1e-15 && a.re < 0.5 && Math.abs(a.re - Math.round(a.re)) < 1e-15;
}

// =============================================================================
// Hurwitz and Riemann zeta
// =============================================================================

/** `zeta(s, a)` by the Euler-Maclaurin formula from the first `a + k` that is large enough. */
function hurwitzByEulerMaclaurin(s: Cx, a: Cx): Estimate {
  const negS = cxNeg(s);
  // For s = 0, -1, ..., -30 the formula ends by itself: it is the Bernoulli polynomial.
  const isPolynomial = s.im === 0 && s.re <= 0 && s.re >= -30 && Number.isInteger(s.re);
  const target = isPolynomial ? 0 : Math.max(24, cxAbs(s) * 0.85 + 20);
  const steps = Math.max(0, Math.ceil(target - a.re));
  if (steps > MAX_STEPS) return { value: NOT_A_NUMBER, loss: Infinity };
  let total = ZERO;
  let largest = 0;
  for (let k = 0; k < steps; k++) {
    const v = a.re + k;
    const term = cxPow({ re: v, im: a.im }, negS);
    total = cxAdd(total, term);
    largest = Math.max(largest, cxAbs(term));
    if (s.re > 1 && v > 0 && cxAbs(term) * (1 + v / (s.re - 1)) <= NEGLIGIBLE * cxAbs(total)) {
      return { value: total, loss: largest / cxAbs(total) };
    }
  }
  const v: Cx = { re: a.re + steps, im: a.im };
  const power = cxPow(v, negS);
  const rest = cxAdd(cxDiv(cxMul(v, power), minusOne(s)), cxScale(power, 0.5));
  largest = Math.max(largest, cxAbs(rest));
  total = cxAdd(total, rest);
  const inverse = cxInv(v);
  const inverse2 = cxMul(inverse, inverse);
  let factor = cxMul(cxMul(s, power), inverse);
  let previous = Infinity;
  const last = isPolynomial ? Math.floor((1 - s.re) / 2) : EULER_MACLAURIN.length;
  for (let j = 1; j <= last; j++) {
    const term = cxScale(factor, EULER_MACLAURIN[j - 1]);
    const size = cxAbs(term);
    if (!isPolynomial && size > previous) break;
    total = cxAdd(total, term);
    previous = size;
    if (!isPolynomial && size <= NEGLIGIBLE * cxAbs(total)) break;
    const rising = cxMul({ re: s.re + 2 * j - 1, im: s.im }, { re: s.re + 2 * j, im: s.im });
    factor = cxMul(cxMul(factor, rising), inverse2);
  }
  return { value: total, loss: largest / cxAbs(total) };
}

/**
 * `zeta(s, a)` for a complex `a` with `Re(a) >= 1` by Hermite's formula (DLMF 25.11.29):
 * `a^(-s) / 2 + a^(1 - s) / (s - 1) + i * integral of [(a + i x)^(-s) - (a - i x)^(-s)] /
 * (e^(2 pi x) - 1)` over `x > 0`. The parts have the size of the result for a negative `Re(s)`,
 * where the terms `(a + k)^(-s)` of the sum are far larger.
 */
function hurwitzByHermite(s: Cx, a: Cx): Estimate {
  const negS = cxNeg(s);
  const power = cxPow(a, negS);
  const step = 0.05;
  // x^(-Re(s)) e^(-2 pi x) is negligible beyond this point.
  const last = Math.log(8 + 2 * cxAbs(s) + cxAbs(a));
  let sum = ZERO;
  let largest = 0;
  for (let j = 0; ; j++) {
    const y = last - j * step;
    const shrink = Math.exp(-y);
    if (shrink > 44) break;
    const x = Math.exp(y - shrink);
    const weight = (x * (1 + shrink)) / Math.expm1(TWO_PI * x);
    const up = cxPow({ re: a.re, im: a.im + x }, negS);
    const down = cxPow({ re: a.re, im: a.im - x }, negS);
    sum = cxAdd(sum, cxScale(cxSub(up, down), weight));
    largest = Math.max(largest, weight * (cxAbs(up) + cxAbs(down)));
  }
  const smooth = cxMul(power, cxAdd({ re: 0.5, im: 0 }, cxDiv(a, minusOne(s))));
  const value = cxAdd(smooth, { re: -step * sum.im, im: step * sum.re });
  return { value, loss: Math.max(largest, cxAbs(smooth)) / cxAbs(value) };
}

/** `zeta(s, a)` for `Re(s) < 0` and `0 < a <= 1` by Hurwitz's formula (DLMF 25.11.9). */
function hurwitzByReflection(s: Cx, a: number): Cx {
  const oneMinusS: Cx = { re: 1 - s.re, im: -s.im };
  let sum = ZERO;
  for (const side of [1, -1]) {
    const w: Cx = { re: Math.cos(TWO_PI * a), im: side * Math.sin(TWO_PI * a) };
    const log: Cx = { re: Math.log(TWO_PI), im: (side * Math.PI) / 2 };
    const front = cxExp(cxAdd(cxLgamma(oneMinusS), cxMul(minusOne(s), log)));
    const periodic =
      a === 1
        ? hurwitzByEulerMaclaurin(oneMinusS, ONE).value
        : insideUnitDisk(w, oneMinusS, ONE).value;
    sum = cxAdd(sum, cxMul(front, cxMul(w, periodic)));
  }
  return sum;
}

/**
 * Complex Hurwitz zeta function `zeta(s, a)`.
 *
 * Valid for all complex `s != 1` and `a` not a non-positive integer. For a complex `a` and an
 * `Im(s)` that is large against `|a|`, the result is far smaller than the terms of the sum and
 * loses digits (7 correct digits for `s = 0.5 + 100i`, `a = 2 - 3i`).
 */
export function cxHurwitzZeta(s: Cx, a: Cx): Cx {
  if (cxIsNaN(s) || cxIsNaN(a) || !cxIsFinite(s) || !cxIsFinite(a)) return NOT_A_NUMBER;
  if (cxAbs(minusOne(s)) < 1e-15) return { re: Infinity, im: 0 };
  if (isPoleOfTerms(a)) return { re: Infinity, im: 0 };
  let prefix = ZERO;
  let start = a;
  if (a.re <= 0) {
    const steps = Math.floor(-a.re) + 1;
    if (steps > MAX_STEPS) return NOT_A_NUMBER;
    for (let k = 0; k < steps; k++) {
      prefix = cxAdd(prefix, cxPow({ re: a.re + k, im: a.im }, cxNeg(s)));
    }
    start = { re: a.re + steps, im: a.im };
  }
  const isPolynomial = s.im === 0 && Number.isInteger(s.re) && s.re >= -30;
  if (a.im === 0 && s.re < -0.5 && !isPolynomial && start.re < 12 + cxAbs(s)) {
    const steps = Math.ceil(start.re) - 1;
    const fraction = start.re - steps;
    let sum = hurwitzByReflection(s, fraction);
    for (let k = 0; k < steps; k++) {
      sum = cxSub(sum, cxPow({ re: fraction + k, im: 0 }, cxNeg(s)));
    }
    return cxAdd(prefix, sum);
  }
  const direct = hurwitzByEulerMaclaurin(s, start);
  // For a large Im(s) the integrand of Hermite's formula oscillates and grows.
  const isSteep = Math.abs(s.im) > 8 + 6 * cxAbs(a);
  if (start.im === 0 || isSteep || direct.loss <= MAX_LOSS) return cxAdd(prefix, direct.value);
  // Hermite's formula has a branch point at x = -i a, so keep away from Re(a) = 0.
  if (start.re < 1) {
    prefix = cxAdd(prefix, cxPow(start, cxNeg(s)));
    start = { re: start.re + 1, im: start.im };
  }
  const hermite = hurwitzByHermite(s, start);
  return cxAdd(prefix, hermite.loss < direct.loss ? hermite.value : direct.value);
}

/**
 * Complex Riemann zeta function `zeta(s)` via Hurwitz zeta and Riemann's
 * functional reflection equation for `Re(s) < 0`.
 */
export function cxZeta(s: Cx): Cx {
  if (cxIsNaN(s) || !cxIsFinite(s)) return NOT_A_NUMBER;
  if (cxAbs(minusOne(s)) < 1e-15) return { re: Infinity, im: 0 };
  if (s.im === 0 && s.re < 0 && s.re % 2 === 0) return { re: 0, im: 0 };
  if (s.re >= 0) return cxHurwitzZeta(s, ONE);
  const oneMinusS: Cx = { re: 1 - s.re, im: -s.im };
  const front = cxAdd(
    cxAdd(cxScale(s, Math.LN2), cxScale(minusOne(s), Math.log(Math.PI))),
    cxLgamma(oneMinusS)
  );
  return cxMul(cxMul(cxExp(front), cxSinPi(cxScale(s, 0.5))), cxHurwitzZeta(oneMinusS, ONE));
}

// =============================================================================
// Lerch transcendent
// =============================================================================

/**
 * `Phi(z, s, a)` for a large `|a ln z|`: `a^(-s) sum (-1)^n (s)_n l_n / a^n`, where the `l_n` are
 * the Taylor coefficients of `1 / (1 - z e^t)`.
 */
function asymptoticInA(z: Cx, s: Cx, a: Cx): Cx {
  const oneMinusZ: Cx = { re: 1 - z.re, im: -z.im };
  const ratio = cxDiv(z, oneMinusZ);
  const inverse = cxInv(a);
  // coefficients[n] = l_n / a^n
  const coefficients: Cx[] = [cxInv(oneMinusZ)];
  let sum = coefficients[0];
  let rising = ONE;
  // The terms fall like n! / |a ln z|^n, but not each one: on the negative axis every second one is 0.
  const count = Math.min(120, cxAbs(a) * cxAbs(cxLogCutAbove(z)));
  let last = Infinity;
  for (let n = 1; n <= count; n++) {
    let next = ZERO;
    let weight = ONE;
    for (let j = 1; j <= n; j++) {
      weight = cxScale(cxMul(weight, inverse), 1 / j);
      next = cxAdd(next, cxMul(coefficients[n - j], weight));
    }
    coefficients.push(cxMul(ratio, next));
    rising = cxMul(rising, { re: -(s.re + n - 1), im: -s.im });
    const term = cxMul(rising, coefficients[n]);
    const size = cxAbs(term);
    sum = cxAdd(sum, term);
    if (Math.max(size, last) <= NEGLIGIBLE * cxAbs(sum)) break;
    last = size;
  }
  return cxMul(cxPow(a, cxNeg(s)), sum);
}

/** `integral of e^(-w u) (1 + u)^(-s)` over `u` from 0 to infinity, `w != 0`. */
function exponentialIntegral(s: Cx, w: Cx): Cx {
  const argument = Math.atan2(w.im, w.re);
  // Turn the ray towards the steepest descent, but not to the singularity at u = -1.
  const angle = Math.max(-1.9, Math.min(1.9, -argument));
  const decay = cxAbs(w) * Math.cos(argument + angle);
  const growth = Math.max(0, -s.re) + Math.abs(s.im) * 0.1;
  let radius = 45 / decay;
  while (decay * radius - growth * Math.log1p(radius) < 45) radius *= 1.5;
  const step = 0.1;
  const scale = Math.min(1, 1 / decay);
  const last = Math.log(radius / scale);
  const direction: Cx = { re: Math.cos(angle), im: Math.sin(angle) };
  let sum = ZERO;
  for (let j = 0; ; j++) {
    const y = last - j * step;
    const shrink = Math.exp(-y);
    if (shrink > 44) break;
    const r = scale * Math.exp(y - shrink);
    const u = cxScale(direction, r);
    const log: Cx = {
      re: 0.5 * Math.log1p(r * (r + 2 * direction.re)),
      im: Math.atan2(u.im, 1 + u.re),
    };
    const value = cxExp(cxNeg(cxAdd(cxMul(w, u), cxMul(s, log))));
    sum = cxAdd(sum, cxScale(value, r * (1 + shrink)));
  }
  return cxMul(cxScale(sum, step), direction);
}

/** `Phi(z, s, a)` for `|mu| < 1` and a large `a` by the Euler-Maclaurin formula, `mu = ln z`. */
function eulerMaclaurinInK(s: Cx, a: Cx, mu: Cx): Cx {
  const muA = cxMul(mu, a);
  let sum = cxAdd(cxMul(a, exponentialIntegral(s, cxNeg(muA))), { re: 0.5, im: 0 });
  // Derivatives d_n of e^(mu t) (1 + t / a)^(-s) at t = 0.
  const top = cxSub(muA, s);
  let before = ZERO;
  let current = ONE;
  for (let n = 0; n < 2 * EULER_MACLAURIN.length - 1; n++) {
    const next = cxDiv(
      cxAdd(cxMul({ re: top.re - n, im: top.im }, current), cxScale(cxMul(mu, before), n)),
      a
    );
    before = current;
    current = next;
    if (n % 2 === 0) {
      const term = cxScale(current, EULER_MACLAURIN[n / 2]);
      sum = cxSub(sum, term);
      if (cxAbs(term) <= NEGLIGIBLE * cxAbs(sum) && n > 4) break;
    }
  }
  return cxMul(cxPow(a, cxNeg(s)), sum);
}

/** `Phi(z, s, a)` for `|z| <= 1`, `z != 1`: direct terms, then an expansion of the rest. */
function byDirectTerms(z: Cx, s: Cx, a: Cx, mu: Cx): Estimate {
  const size = cxAbs(mu);
  const order = cxAbs(s);
  const wide = (40 + 1.5 * order) / size;
  const target = size < 1 ? Math.min(wide, 40 + 2 * order) : wide;
  let sum = ZERO;
  let largest = 0;
  let power = ONE;
  let k = 0;
  for (; k <= MAX_STEPS; k++) {
    const v: Cx = { re: a.re + k, im: a.im };
    if (v.re >= 0 && cxAbs(v) >= target) break;
    const term = cxMul(power, cxPow(v, cxNeg(s)));
    sum = cxAdd(sum, term);
    const magnitude = cxAbs(term);
    if (magnitude > largest) largest = magnitude;
    // The ratio of the terms is |z| (1 + 1/v)^(-s); it stays below sqrt|z| from here.
    if (
      v.re > 0 &&
      -2 * s.re < -mu.re * v.re &&
      magnitude <= NEGLIGIBLE * cxAbs(sum) * -Math.expm1(mu.re / 2)
    ) {
      return { value: sum, loss: largest / cxAbs(sum) };
    }
    power = cxMul(power, z);
  }
  if (k > MAX_STEPS) return { value: NOT_A_NUMBER, loss: Infinity };
  const start: Cx = { re: a.re + k, im: a.im };
  const rest = cxAbs(start) >= wide ? asymptoticInA(z, s, start) : eulerMaclaurinInK(s, start, mu);
  const tail = cxMul(power, rest);
  const value = cxAdd(sum, tail);
  return { value, loss: Math.max(largest, cxAbs(tail)) / cxAbs(value) };
}

/**
 * Lerch's transformation `Phi(z, s, a) = z^(-a) Gamma(1 - s) sum_k (2 pi i k - mu)^(s - 1)
 * e^(2 pi i k a)` over all integers `k`, for `Re(s) < 0` and `0 < a <= 1`, `Im(mu) <= 0`.
 */
function byLatticeSum(s: Cx, a: number, mu: Cx): Cx {
  const oneMinusS: Cx = { re: 1 - s.re, im: -s.im };
  const gamma = cxLgamma(oneMinusS);
  const above = halfLattice(1, s, { re: a, im: 0 }, mu);
  const below = halfLattice(-1, s, { re: a, im: 0 }, mu);
  return cxMul(cxAdd(above.value, below.value), cxExp(cxSub(gamma, cxScale(mu, a))));
}

/** The terms of the lattice sum with `k >= 0` (`side = 1`) or `k < 0` (`side = -1`). */
function halfLattice(side: 1 | -1, s: Cx, a: Cx, mu: Cx): Estimate {
  const oneMinusS: Cx = { re: 1 - s.re, im: -s.im };
  const shift = cxDiv(mu, { re: 0, im: TWO_PI });
  const w = cxExp({ re: -side * TWO_PI * a.im, im: side * TWO_PI * a.re });
  const front = cxExp(cxMul(minusOne(s), { re: Math.log(TWO_PI), im: (side * Math.PI) / 2 }));
  const start: Cx = side === 1 ? cxNeg(shift) : { re: 1 + shift.re, im: shift.im };
  const isOne = a.im === 0 && Number.isInteger(a.re);
  const { value, loss } = isOne
    ? { value: cxHurwitzZeta(oneMinusS, start), loss: 1 }
    : insideUnitDisk(w, oneMinusS, start);
  return { value: cxMul(side === 1 ? front : cxMul(front, w), value), loss };
}

/** `Phi(z, s, a)` for `|z| <= 1`, `z != 1`. */
function insideUnitDisk(z: Cx, s: Cx, a: Cx): Estimate {
  if (z.im > 0) {
    const mirrored = insideUnitDisk(conjugate(z), conjugate(s), conjugate(a));
    return { value: conjugate(mirrored.value), loss: mirrored.loss };
  }
  const log = cxLogCutAbove(z);
  const mu: Cx = z.im === 0 && z.re < 0 ? { re: log.re, im: -Math.PI } : log;
  const direct = byDirectTerms(z, s, a, mu);
  if (direct.loss <= MAX_LOSS) return direct;
  if (a.im !== 0) {
    const integral = byLaplaceIntegral(s, a, mu);
    return integral.loss < direct.loss ? integral : direct;
  }
  if (s.re >= -0.5) return direct;
  const steps = Math.ceil(a.re) - 1;
  if (steps < 0 || steps > 1000) return direct;
  const fraction = a.re - steps;
  let value = byLatticeSum(s, fraction, mu);
  let loss = 1;
  if (steps > 0) {
    // z^steps Phi(z, s, a) = Phi(z, s, fraction) - the first terms
    let power = ONE;
    let largest = cxAbs(value);
    for (let k = 0; k < steps; k++) {
      const term = cxMul(power, cxPow({ re: fraction + k, im: 0 }, cxNeg(s)));
      largest = Math.max(largest, cxAbs(term));
      value = cxSub(value, term);
      power = cxMul(power, z);
    }
    loss = largest / cxAbs(value);
    value = cxDiv(value, power);
  }
  return loss < direct.loss ? { value, loss } : direct;
}

function conjugate(z: Cx): Cx {
  return { re: z.re, im: -z.im };
}

/** Mean of `f(1 + w)` over a circle, weighted to give `f(1 + offset)` (Cauchy's formula). */
function cauchyMeanAroundOne(offset: Cx, f: (x: Cx) => Estimate): Estimate {
  const points = 36;
  let sum = ZERO;
  let error = 0;
  for (let j = 0; j < points; j++) {
    const turn = (TWO_PI * (j + 0.5)) / points;
    const w: Cx = { re: 0.35 * Math.cos(turn), im: 0.35 * Math.sin(turn) };
    const { value, loss } = f({ re: 1 + w.re, im: w.im });
    sum = cxAdd(sum, cxMul(value, cxDiv(w, cxSub(w, offset))));
    error = Math.max(error, loss * cxAbs(value));
  }
  const mean = cxScale(sum, 1 / points);
  return { value: mean, loss: error / cxAbs(mean) };
}

/**
 * The coefficients of `P` in `(-d/dt)^m [e^(-a t) / (1 - z e^(-t))] = e^(-a t) P(v)` with
 * `v = z e^(-t) / (1 - z e^(-t))`. They are positive for `a > 0`.
 */
function derivativePolynomial(a: Cx, m: number): Cx[] {
  let p: Cx[] = [ONE, ONE];
  for (let step = 0; step < m; step++) {
    const next: Cx[] = [];
    for (let k = 0; k <= p.length; k++) {
      const same = k < p.length ? cxMul(p[k], { re: a.re + k, im: a.im }) : ZERO;
      next.push(k > 0 ? cxAdd(same, cxScale(p[k - 1], k - 1)) : same);
    }
    p = next;
  }
  return p;
}

/** The value of a polynomial, and the sum of the sizes of its terms. */
function evaluatePolynomial(p: readonly Cx[], x: Cx): { value: Cx; bound: number } {
  const size = cxAbs(x);
  let value = ZERO;
  let bound = 0;
  for (let k = p.length - 1; k >= 0; k--) {
    value = cxAdd(cxMul(value, x), p[k]);
    bound = bound * size + cxAbs(p[k]);
  }
  return { value, bound };
}

/**
 * `1 / Gamma(q) * integral of t^(q - 1) (-d/dt)^m [e^(-a t) / (1 - z e^(-t))]` with `q = s + m`,
 * `Re(q) > 0`, for `Re(a) > 0`: the integral of DLMF 25.14.5 after `m` integrations by parts. The
 * path is the ray between `mu` and `mu + 2 pi i`, turned to where the integrand cancels least.
 */
function byLaplaceIntegral(s: Cx, a: Cx, mu: Cx): Estimate {
  const parts = Math.max(0, Math.ceil(1 - s.re));
  const q: Cx = { re: s.re + parts, im: s.im };
  const p = derivativePolynomial(a, parts);
  const poleAngle = (k: number): number => Math.atan2(mu.im + TWO_PI * k, mu.re);
  const tilt = Math.atan2(a.im, a.re);
  const lowest = Math.max(-Math.PI / 2, -Math.PI / 2 - tilt);
  const highest = Math.min(Math.PI / 2, Math.PI / 2 - tilt);
  const room = (angle: number): number => {
    let free = Math.min(angle - lowest, highest - angle);
    for (let k = -8; k <= 8; k++) free = Math.min(free, Math.abs(angle - poleAngle(k)));
    return free;
  };
  // The logarithm of the size of the integral of |t^(q - 1) e^(-a t)| on a ray.
  const size = (angle: number): number => -q.re * Math.log(Math.cos(angle + tilt)) - q.im * angle;
  let angle = 0;
  let best = Infinity;
  const rays = 64;
  for (let k = 1; k < rays; k++) {
    const candidate = lowest + ((highest - lowest) * k) / rays;
    const cost = size(candidate) + 0.3 / Math.max(1e-9, room(candidate));
    if (cost < best) {
      best = cost;
      angle = candidate;
    }
  }
  // The error of the trapezoidal rule is e^(-2 pi w / step) times the size at an angle w away.
  let step = 0;
  for (let k = 1; k <= 19; k++) {
    const w = (k / 20) * room(angle);
    // The poles have the order m + 1.
    const growth =
      Math.max(size(angle + w), size(angle - w)) - size(angle) - (parts + 1) * Math.log1p(-k / 20);
    step = Math.max(step, (TWO_PI * w) / (39 + growth));
  }
  const decay = cxAbs(a) * Math.cos(angle + tilt);
  let radius = (45 + 3 * q.re) / decay;
  while (decay * radius - (q.re - 1) * Math.log(radius) < 45) radius *= 1.5;
  const last = Math.log(radius);
  // Below the peak, at t = q / |a|, the integrand falls like t^q.
  const first = Math.log(q.re / decay) - 40 / q.re - 3;
  const logGamma = cxLgamma(q);
  let sum = ZERO;
  let largest = 0;
  for (let j = 0; j * step <= last - first; j++) {
    const log: Cx = { re: last - j * step, im: angle };
    const t = cxExp(log);
    const front = cxExp(cxSub(cxSub(cxMul(q, log), logGamma), cxMul(a, t)));
    const decayed = cxExp(cxSub(mu, t));
    const v = cxDiv(decayed, { re: 1 - decayed.re, im: -decayed.im });
    const { value: factor, bound } = evaluatePolynomial(p, v);
    sum = cxAdd(sum, cxMul(front, factor));
    largest = Math.max(largest, cxAbs(front) * bound);
  }
  let value = cxScale(sum, step);
  // Poles between the original ray and the turned one: 2 pi i / Gamma(s) t^(s - 1) e^(-a t).
  for (let k = -8; k <= 8; k++) {
    const isCrossed = k >= 1 ? poleAngle(k) < angle : poleAngle(k) > angle;
    if (mu.re <= 0 || !isCrossed) continue;
    const pole: Cx = { re: mu.re, im: mu.im + TWO_PI * k };
    const log: Cx = { re: Math.log(cxAbs(pole)), im: poleAngle(k) };
    const residue = cxMul(
      cxExp(cxSub(cxMul(minusOne(s), log), cxMul(a, pole))),
      cxMul(cxRgamma(s), { re: 0, im: k >= 1 ? TWO_PI : -TWO_PI })
    );
    largest = Math.max(largest, cxAbs(residue));
    value = cxAdd(value, residue);
  }
  return { value, loss: largest / cxAbs(value) };
}

/**
 * The inversion that joins `Phi(z, s, a)`, `Phi(1 / z, s, 1 - a)` and one half of the lattice
 * sum, for `0 < Re(a) < 1` and `Im(z) <= 0`.
 */
function byInversion(z: Cx, s: Cx, a: Cx, mu: Cx): Estimate {
  // The half whose sum has |e^(2 pi i k a)| <= 1, and for a real `a` the smaller phase factor.
  const side = a.im > 0 || (a.im === 0 && s.im < 0) ? 1 : -1;
  const phase = cxExp({ re: side * Math.PI * s.im, im: -side * Math.PI * s.re });
  const inverse = cxInv(z);
  const other = insideUnitDisk(inverse, s, { re: 1 - a.re, im: -a.im });
  const half = halfLattice(side, s, a, mu);
  const lattice = cxMul(cxExp(cxNeg(cxMul(a, mu))), half.value);
  const front = cxMul(cxRgamma(s), { re: 0, im: side * TWO_PI });
  const first = cxMul(front, lattice);
  const second = cxMul(inverse, other.value);
  const difference = cxSub(first, second);
  return {
    value: cxMul(phase, difference),
    loss: Math.max(half.loss * cxAbs(first), other.loss * cxAbs(second)) / cxAbs(difference),
  };
}

/** `Phi(z, s, a)` for `|z| > 1`, `Im(z) <= 0`, `Re(a) > 0`. */
function outsideUnitDisk(z: Cx, s: Cx, a: Cx): Cx {
  const mu = cxLogCutAbove(z);
  if (z.im === 0 && z.re < 0) mu.im = -Math.PI;
  if (cxAbs(a) * cxAbs(mu) >= 40 + 1.5 * cxAbs(s)) return asymptoticInA(z, s, a);
  if (s.re >= 1) return byLaplaceIntegral(s, a, mu).value;
  const inverted = byInversionAndSteps(z, s, a, mu);
  if (inverted.loss <= MAX_LOSS) return inverted.value;
  const series = cxAbs(mu) < 2 ? inPowersOfLog(s, a, mu) : inverted;
  const best = series.loss < inverted.loss ? series : inverted;
  if (best.loss <= MAX_LOSS) return best.value;
  // The integrand reaches as far as 1 / a, so step from a small a to a + 1.
  const isSmall = a.re < 0.5;
  const integral = byLaplaceIntegral(s, isSmall ? { re: a.re + 1, im: a.im } : a, mu);
  if (integral.loss >= best.loss) return best.value;
  return isSmall ? cxAdd(cxPow(a, cxNeg(s)), cxMul(z, integral.value)) : integral.value;
}

/**
 * `Phi = z^(-a) (Gamma(1 - s) (-mu)^(s - 1) + sum zeta(s - k, a) mu^k / k!)` for `|mu| < 2 pi`,
 * `Re(s) < 1` and `Im(mu) <= 0`: Erdelyi's expansion (Higher Transcendental Functions, 1.11(8)).
 */
function inPowersOfLog(s: Cx, a: Cx, mu: Cx): Estimate {
  const logMinusMu: Cx = { re: Math.log(cxAbs(mu)), im: Math.atan2(Math.abs(mu.im), -mu.re) };
  const gamma = cxLgamma({ re: 1 - s.re, im: -s.im });
  let sum = cxExp(cxAdd(gamma, cxMul(minusOne(s), logMinusMu)));
  let largest = cxAbs(sum);
  let power = ONE;
  for (let k = 0; k <= 80; k++) {
    const term = cxMul(cxHurwitzZeta({ re: s.re - k, im: s.im }, a), power);
    sum = cxAdd(sum, term);
    const size = cxAbs(term);
    largest = Math.max(largest, size);
    if (k > 2 && size <= NEGLIGIBLE * largest) break;
    power = cxScale(cxMul(power, mu), 1 / (k + 1));
  }
  return { value: cxMul(cxExp(cxNeg(cxMul(a, mu))), sum), loss: largest / cxAbs(sum) };
}

/** The inversion for any `a` with `Re(a) > 0`, by the recurrence from `0 < Re(a) <= 1`. */
function byInversionAndSteps(z: Cx, s: Cx, a: Cx, mu: Cx): Estimate {
  // Each step to a + 1 multiplies an error by 1 / z.
  const steps = Math.ceil(a.re) - 1;
  if (steps > MAX_STEPS) return { value: NOT_A_NUMBER, loss: Infinity };
  const base: Cx = { re: a.re - steps, im: a.im };
  // Two parts of the inversion have a pole at integer values of a, which cancels.
  const offset: Cx = { re: base.re - Math.round(base.re), im: base.im };
  const isNearInteger = cxAbs(offset) < 0.12;
  let { value, loss } = isNearInteger
    ? cauchyMeanAroundOne(offset, (point) => outsideNearOne(z, s, point, mu))
    : byInversion(z, s, base, mu);
  // The error of `value`, in units of the rounding error of 1.
  let error = loss * cxAbs(value);
  if (isNearInteger && base.re < 0.5) {
    value = cxAdd(cxPow(base, cxNeg(s)), cxMul(z, value));
    error *= cxAbs(z);
  }
  for (let k = 0; k < steps; k++) {
    const term = cxPow({ re: base.re + k, im: base.im }, cxNeg(s));
    error = (error + cxAbs(term)) / cxAbs(z);
    value = cxDiv(cxSub(value, term), z);
  }
  loss = error / cxAbs(value);
  return { value, loss };
}

/** The inversion for `a` on a circle around 1, by the recurrence where `Re(a) > 1`. */
function outsideNearOne(z: Cx, s: Cx, a: Cx, mu: Cx): Estimate {
  if (a.re < 1) return byInversion(z, s, a, mu);
  const base: Cx = { re: a.re - 1, im: a.im };
  const { value, loss } = byInversion(z, s, base, mu);
  const term = cxPow(base, cxNeg(s));
  const difference = cxSub(value, term);
  return {
    value: cxDiv(difference, z),
    loss: Math.max(loss * cxAbs(value), cxAbs(term)) / cxAbs(difference),
  };
}

/**
 * Lerch transcendent `Phi(z, s, a) = sum z^k / (a + k)^s`, continued analytically with the branch
 * cut `z >= 1`, on which the value is the limit from below. The powers are principal values.
 *
 * Infinity for `a = 0, -1, -2, ...` and for `z = 1` with a real `s <= 1`; NaN for an `a` with a
 * real part below -10^7.
 */
export function cxLerchPhi(z: Cx, s: Cx, a: Cx): Cx {
  if (cxIsNaN(z) || cxIsNaN(s) || cxIsNaN(a)) return NOT_A_NUMBER;
  if (!cxIsFinite(z) || !cxIsFinite(s) || !cxIsFinite(a)) return NOT_A_NUMBER;
  if (isPoleOfTerms(a)) return { re: Infinity, im: 0 };
  if (z.re === 0 && z.im === 0) return cxPow(a, cxNeg(s));
  if (z.re === 1 && z.im === 0) {
    return s.re <= 1 && s.im === 0 ? { re: Infinity, im: 0 } : cxHurwitzZeta(s, a);
  }
  if (s.im === 0 && s.re <= 0 && s.re >= -60 && Number.isInteger(s.re)) {
    // A rational function of z and a polynomial in a.
    const p = derivativePolynomial(a, -s.re);
    const { value, bound } = evaluatePolynomial(p, cxDiv(z, { re: 1 - z.re, im: -z.im }));
    // The steps to Re(a) > 0 below lose a factor |z| each.
    const limit = a.re <= 0 && cxAbs(z) > 1 ? 1e6 : MAX_LOSS;
    if (bound <= limit * cxAbs(value)) return value;
  }
  if (a.re <= 0) {
    // The powers of a negative base break the reflections below, so step to Re(a) > 0 first.
    const steps = Math.floor(-a.re) + 1;
    if (steps > MAX_STEPS) return NOT_A_NUMBER;
    let value = cxLerchPhi(z, s, { re: a.re + steps, im: a.im });
    for (let k = steps - 1; k >= 0; k--) {
      value = cxAdd(cxPow({ re: a.re + k, im: a.im }, cxNeg(s)), cxMul(z, value));
    }
    return value;
  }
  if (cxAbs(z) <= 1) return insideUnitDisk(z, s, a).value;
  if (z.im > 0) return conjugate(outsideUnitDisk(conjugate(z), conjugate(s), conjugate(a)));
  return outsideUnitDisk(z, s, a);
}
