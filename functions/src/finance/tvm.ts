/**
 * Time-value-of-money (TVM), loan amortization, and compounding functions
 * matching PTC Mathcad Prime 12 and Excel/numpy-financial conventions.
 *
 * Sign convention:
 * - Cash outflows (payments paid, initial investments) are negative.
 * - Cash inflows (loan proceeds received, redemptions) are positive.
 * - Satisfies `pv*(1+r)^n + pmt*(1+r*type)*((1+r)^n - 1)/r + fv = 0`.
 * - For `cnper` and `crate`, `pv` and `fv` share the same sign (`fv = pv*(1+r)^n`).
 *
 * @packageDocumentation
 */

import { NumericError } from '@danielsimonjr/mathts-core/internal';
import {
  annuityFactor,
  assertFinanceNumber,
  assertOptionalNumber,
  assertPaymentTiming,
  compoundFactor,
  anyFinanceNaN,
  normalizeZero,
  pvAnnuityFactor,
  solveFinancialRoot,
} from './validation.js';
import type { PaymentTiming } from './validation.js';

/**
 * Present value of a series of constant periodic payments and optional lump-sum future value.
 *
 * Computes the present value satisfying
 * `pv * (1 + rate)^nper + pmt * (1 + rate * type) * ((1 + rate)^nper - 1) / rate + fv = 0`,
 * using `log1p`/`expm1` so `rate -> 0` stays accurate.
 *
 * @param rate - Interest rate per compounding period
 * @param nper - Total number of compounding periods
 * @param pmt - Constant periodic payment (negative for outflow)
 * @param fv - Future value lump sum at end of final period (default `0`)
 * @param type - Payment timing: `0` end of period (default), `1` beginning of period
 * @returns Present value
 * @throws `TypeError` when any argument is not a number
 * @throws `RangeError` when `type` is neither `0` nor `1`
 *
 * @example
 * ```ts
 * pv(0.05 / 12, 120, -100) // => ~9428.135
 * ```
 */
export function pv(
  rate: number,
  nper: number,
  pmt: number,
  fv = 0,
  type: PaymentTiming = 0
): number {
  const r = assertFinanceNumber(rate, 'rate', 'pv');
  const n = assertFinanceNumber(nper, 'nper', 'pv');
  const p = assertFinanceNumber(pmt, 'pmt', 'pv');
  const f = assertOptionalNumber(fv, 0, 'fv', 'pv');
  const t = assertOptionalNumber(type, 0, 'type', 'pv');

  if (anyFinanceNaN(r, n, p, f, t)) return NaN;
  const timing = assertPaymentTiming(t, 'pv');

  if (r === 0) {
    return normalizeZero(-(f + p * n));
  }

  const pvFactor = pvAnnuityFactor(r, n);
  const disc = compoundFactor(r, -n);
  return normalizeZero(-(f * disc + p * (1 + r * timing) * pvFactor));
}

/**
 * Future value of an investment or loan given constant periodic payments and an initial present value.
 *
 * Computes
 * `fv = -(pv * (1 + rate)^nper + pmt * (1 + rate * type) * ((1 + rate)^nper - 1) / rate)`
 * using `log1p`/`expm1` so `rate -> 0` stays accurate.
 *
 * @param rate - Interest rate per compounding period
 * @param nper - Total number of compounding periods
 * @param pmt - Constant periodic payment (negative for outflow)
 * @param pvValue - Present value / initial lump sum (default `0`)
 * @param type - Payment timing: `0` end of period (default), `1` beginning of period
 * @returns Future value
 * @throws `TypeError` when any argument is not a number
 * @throws `RangeError` when `type` is neither `0` nor `1`
 *
 * @example
 * ```ts
 * fv(0.05 / 12, 120, -100, -100) // => ~15692.929
 * ```
 */
export function fv(
  rate: number,
  nper: number,
  pmt: number,
  pvValue = 0,
  type: PaymentTiming = 0
): number {
  const r = assertFinanceNumber(rate, 'rate', 'fv');
  const n = assertFinanceNumber(nper, 'nper', 'fv');
  const p = assertFinanceNumber(pmt, 'pmt', 'fv');
  const present = assertOptionalNumber(pvValue, 0, 'pv', 'fv');
  const t = assertOptionalNumber(type, 0, 'type', 'fv');

  if (anyFinanceNaN(r, n, p, present, t)) return NaN;
  const timing = assertPaymentTiming(t, 'fv');

  if (r === 0) {
    return normalizeZero(-(present + p * n));
  }

  const growth = compoundFactor(r, n);
  const factor = annuityFactor(r, n);
  return normalizeZero(-(present * growth + p * (1 + r * timing) * factor));
}

/**
 * Constant periodic payment required to amortize a loan or reach a target future value.
 *
 * Uses overflow-safe `log1p`/`expm1` scaling so both `rate -> 0` (`pmt = -(pv + fv) / nper`)
 * and large `nper` stay accurate.
 *
 * @param rate - Interest rate per compounding period
 * @param nper - Total number of compounding periods
 * @param pvValue - Present value / loan principal
 * @param fvValue - Target future value after the final payment (default `0`)
 * @param type - Payment timing: `0` end of period (default), `1` beginning of period
 * @returns Constant periodic payment
 * @throws `TypeError` when any argument is not a number
 * @throws `RangeError` when `type` is neither `0` nor `1`
 *
 * @example
 * ```ts
 * pmt(0.06 / 12, 60, 10000) // => ~-193.328
 * ```
 */
export function pmt(
  rate: number,
  nper: number,
  pvValue: number,
  fvValue = 0,
  type: PaymentTiming = 0
): number {
  const r = assertFinanceNumber(rate, 'rate', 'pmt');
  const n = assertFinanceNumber(nper, 'nper', 'pmt');
  const present = assertFinanceNumber(pvValue, 'pv', 'pmt');
  const future = assertOptionalNumber(fvValue, 0, 'fv', 'pmt');
  const t = assertOptionalNumber(type, 0, 'type', 'pmt');

  if (anyFinanceNaN(r, n, present, future, t)) return NaN;
  const timing = assertPaymentTiming(t, 'pmt');

  if (n === 0) return NaN;
  if (r === 0) {
    return normalizeZero(-(present + future) / n);
  }

  const when = 1 + r * timing;
  if (r > -1) {
    const x = n * Math.log1p(r);
    if (x >= 0) {
      // Avoid overflow when (1 + r)^n is large
      const disc = Math.exp(-x);
      const pvFac = -Math.expm1(-x) / r;
      return normalizeZero(-(present + future * disc) / (when * pvFac));
    }
    const growth = Math.exp(x);
    const fvFac = Math.expm1(x) / r;
    return normalizeZero(-(present * growth + future) / (when * fvFac));
  }

  const growth = Math.pow(1 + r, n);
  const fvFac = (growth - 1) / r;
  return normalizeZero(-(present * growth + future) / (when * fvFac));
}

/**
 * Interest portion of a periodic loan or annuity payment for a given period `per` (`1 <= per <= nper`).
 *
 * For `type = 1` (beginning of period), the first payment occurs immediately at `t = 0` so
 * `ipmt(..., per = 1, ..., type = 1) === 0`.
 *
 * @param rate - Interest rate per compounding period
 * @param per - Payment period index (`1 <= per <= nper`)
 * @param nper - Total number of compounding periods
 * @param pvValue - Present value / loan principal
 * @param fvValue - Target future value (default `0`)
 * @param type - Payment timing: `0` end of period (default), `1` beginning of period
 * @returns Interest portion of the payment in period `per`
 * @throws `TypeError` when any argument is not a number
 * @throws `RangeError` when `type` is invalid or `per` is outside `[1, nper]`
 *
 * @example
 * ```ts
 * ipmt(0.06 / 12, 1, 60, 10000) // => -50
 * ```
 */
export function ipmt(
  rate: number,
  per: number,
  nper: number,
  pvValue: number,
  fvValue = 0,
  type: PaymentTiming = 0
): number {
  const r = assertFinanceNumber(rate, 'rate', 'ipmt');
  const k = assertFinanceNumber(per, 'per', 'ipmt');
  const n = assertFinanceNumber(nper, 'nper', 'ipmt');
  const present = assertFinanceNumber(pvValue, 'pv', 'ipmt');
  const future = assertOptionalNumber(fvValue, 0, 'fv', 'ipmt');
  const t = assertOptionalNumber(type, 0, 'type', 'ipmt');

  if (anyFinanceNaN(r, k, n, present, future, t)) return NaN;
  const timing = assertPaymentTiming(t, 'ipmt');

  if (!Number.isFinite(k) || !Number.isFinite(n) || n <= 0 || k < 1 || k > n) {
    throw new RangeError('ipmt: per must satisfy 1 <= per <= nper with finite positive nper');
  }

  if (r === 0) return 0;
  if (timing === 1 && k === 1) return 0;

  const payment = pmt(r, n, present, future, timing);
  if (timing === 0) {
    const balanceNeg = fv(r, k - 1, payment, present, 0);
    return normalizeZero(balanceNeg * r);
  }
  // Beginning-of-period payment at period k >= 2 accrues interest over period k-1 on (pv + pmt)
  const balanceNeg = fv(r, k - 2, payment, present + payment, 0);
  return normalizeZero(balanceNeg * r);
}

/**
 * Principal portion of a periodic loan or annuity payment for a given period `per` (`1 <= per <= nper`).
 *
 * Satisfies `ipmt(...) + ppmt(...) === pmt(...)`.
 *
 * @param rate - Interest rate per compounding period
 * @param per - Payment period index (`1 <= per <= nper`)
 * @param nper - Total number of compounding periods
 * @param pvValue - Present value / loan principal
 * @param fvValue - Target future value (default `0`)
 * @param type - Payment timing: `0` end of period (default), `1` beginning of period
 * @returns Principal portion of the payment in period `per`
 * @throws `TypeError` when any argument is not a number
 * @throws `RangeError` when `type` is invalid or `per` is outside `[1, nper]`
 *
 * @example
 * ```ts
 * ppmt(0.06 / 12, 1, 60, 10000) // => ~-143.328
 * ```
 */
export function ppmt(
  rate: number,
  per: number,
  nper: number,
  pvValue: number,
  fvValue = 0,
  type: PaymentTiming = 0
): number {
  const r = assertFinanceNumber(rate, 'rate', 'ppmt');
  const k = assertFinanceNumber(per, 'per', 'ppmt');
  const n = assertFinanceNumber(nper, 'nper', 'ppmt');
  const present = assertFinanceNumber(pvValue, 'pv', 'ppmt');
  const future = assertOptionalNumber(fvValue, 0, 'fv', 'ppmt');
  const t = assertOptionalNumber(type, 0, 'type', 'ppmt');

  if (anyFinanceNaN(r, k, n, present, future, t)) return NaN;
  const timing = assertPaymentTiming(t, 'ppmt');

  if (!Number.isFinite(k) || !Number.isFinite(n) || n <= 0 || k < 1 || k > n) {
    throw new RangeError('ppmt: per must satisfy 1 <= per <= nper with finite positive nper');
  }

  const totalPmt = pmt(r, n, present, future, timing);
  const interestPmt = ipmt(r, k, n, present, future, timing);
  return normalizeZero(totalPmt - interestPmt);
}

/**
 * Number of compounding periods required for an investment or loan with constant periodic payments.
 *
 * Uses `log1p((-r * (pv + fv)) / (pmt * (1 + r * type) + pv * r)) / log1p(r)` so
 * `rate -> 0` converges smoothly to `-(pv + fv) / pmt` without cancellation.
 *
 * @param rate - Interest rate per compounding period
 * @param pmtValue - Constant periodic payment
 * @param pvValue - Present value
 * @param fvValue - Target future value (default `0`)
 * @param type - Payment timing: `0` end of period (default), `1` beginning of period
 * @returns Number of compounding periods (or `NaN` if no real solution exists)
 * @throws `TypeError` when any argument is not a number
 * @throws `RangeError` when `type` is neither `0` nor `1`
 *
 * @example
 * ```ts
 * nper(0.07 / 12, -150, 8000) // => ~64.073
 * ```
 */
export function nper(
  rate: number,
  pmtValue: number,
  pvValue: number,
  fvValue = 0,
  type: PaymentTiming = 0
): number {
  const r = assertFinanceNumber(rate, 'rate', 'nper');
  const p = assertFinanceNumber(pmtValue, 'pmt', 'nper');
  const present = assertFinanceNumber(pvValue, 'pv', 'nper');
  const future = assertOptionalNumber(fvValue, 0, 'fv', 'nper');
  const t = assertOptionalNumber(type, 0, 'type', 'nper');

  if (anyFinanceNaN(r, p, present, future, t)) return NaN;
  const timing = assertPaymentTiming(t, 'nper');

  if (r === 0) {
    if (p === 0) return NaN;
    return normalizeZero(-(present + future) / p);
  }
  if (r <= -1) return NaN;

  const denom = p * (1 + r * timing) + present * r;
  if (denom === 0) return NaN;

  const delta = (-r * (present + future)) / denom;
  if (1 + delta <= 0) return NaN;

  return normalizeZero(Math.log1p(delta) / Math.log1p(r));
}

/**
 * Evaluates the TVM residual `g(r) = pv * (1 + r)^n + pmt * (1 + r*type) * ((1+r)^n - 1)/r + fv`
 * and its analytical derivative `g'(r)` stably for `r > -1`.
 */
function tvmResidualAndDeriv(
  r: number,
  n: number,
  p: number,
  present: number,
  future: number,
  timing: PaymentTiming
): { readonly value: number; readonly deriv: number } {
  if (Math.abs(r) < 1e-8) {
    // High-order Taylor series around r = 0 avoids 0/0 in ((1+r)^n - 1)/r and its derivative
    const n1 = n - 1;
    const n2 = n - 2;
    const n3 = n - 3;
    const c = 1 + n * r + 0.5 * n * n1 * r * r + (n * n1 * n2 * r * r * r) / 6;
    const dc = n + n * n1 * r + 0.5 * n * n1 * n2 * r * r;
    const a =
      n + 0.5 * n * n1 * r + (n * n1 * n2 * r * r) / 6 + (n * n1 * n2 * n3 * r * r * r) / 24;
    const da = 0.5 * n * n1 + (n * n1 * n2 * r) / 3 + (n * n1 * n2 * n3 * r * r) / 8;
    const when = 1 + r * timing;
    return {
      value: present * c + p * when * a + future,
      deriv: present * dc + p * (timing * a + when * da),
    };
  }

  const log1pr = Math.log1p(r);
  const x = n * log1pr;
  const c = Math.exp(x);
  const cm1 = Math.expm1(x);
  const inv1pr = 1 / (1 + r);
  const dc = n * c * inv1pr;
  const a = cm1 / r;
  const da = (r * dc - cm1) / (r * r);
  const when = 1 + r * timing;

  return {
    value: present * c + p * when * a + future,
    deriv: present * dc + p * (timing * a + when * da),
  };
}

/**
 * Periodic interest rate per compounding period for an annuity or loan.
 *
 * Solves `pv * (1 + r)^nper + pmt * (1 + r * type) * ((1 + r)^nper - 1) / r + fv = 0`
 * for `r > -1` using safeguarded Newton-Raphson with bracketed Brent fallback.
 * Throws a `NumericError` when cash flows lack a sign change (all same sign).
 *
 * @param nper - Total number of compounding periods (`> 0`)
 * @param pmtValue - Constant periodic payment
 * @param pvValue - Present value
 * @param fvValue - Future value (default `0`)
 * @param type - Payment timing: `0` end of period (default), `1` beginning of period
 * @param guess - Initial guess for the periodic interest rate (default `0.1`)
 * @returns Periodic interest rate `r > -1`
 * @throws `TypeError` when any argument is not a number
 * @throws `RangeError` when `nper <= 0`, `type` is invalid, or finite cash flows are non-finite
 * @throws `NumericError` when no real rate exists (e.g., cash flows do not change sign)
 *
 * @example
 * ```ts
 * rate(60, -193.3280152942811, 10000) // => ~0.005 (6% / 12)
 * ```
 */
export function rate(
  nper: number,
  pmtValue: number,
  pvValue: number,
  fvValue = 0,
  type: PaymentTiming = 0,
  guess = 0.1
): number {
  const n = assertFinanceNumber(nper, 'nper', 'rate');
  const p = assertFinanceNumber(pmtValue, 'pmt', 'rate');
  const present = assertFinanceNumber(pvValue, 'pv', 'rate');
  const future = assertOptionalNumber(fvValue, 0, 'fv', 'rate');
  const t = assertOptionalNumber(type, 0, 'type', 'rate');
  const g = assertOptionalNumber(guess, 0.1, 'guess', 'rate');

  if (anyFinanceNaN(n, p, present, future, t, g)) return NaN;
  const timing = assertPaymentTiming(t, 'rate');

  if (!Number.isFinite(n) || n <= 0) {
    throw new RangeError('rate: nper must be a finite positive number');
  }
  if (
    !Number.isFinite(p) ||
    !Number.isFinite(present) ||
    !Number.isFinite(future) ||
    !Number.isFinite(g)
  ) {
    throw new RangeError('rate: pmt, pv, fv, and guess must be finite numbers');
  }

  // Exact closed form when periodic payment is zero: pv * (1 + r)^n + fv = 0
  if (p === 0) {
    if (present === 0 && future === 0) return 0;
    if (present === 0 || future === 0 || -future / present <= 0) {
      throw new NumericError({
        reason: 'convergence',
        message: 'rate: cash flows must include at least one positive and one negative value',
      });
    }
    return normalizeZero(Math.expm1(Math.log(-future / present) / n));
  }

  // Check for sign change among [present, p, future]
  const hasPos = present > 0 || p > 0 || future > 0;
  const hasNeg = present < 0 || p < 0 || future < 0;
  if (!hasPos || !hasNeg) {
    throw new NumericError({
      reason: 'convergence',
      message: 'rate: cash flows must include at least one positive and one negative value',
    });
  }

  // Check exact zero-rate root first
  const zeroVal = present + p * n + future;
  const scale = Math.abs(present) + Math.abs(p) * n + Math.abs(future);
  if (Math.abs(zeroVal) <= 1e-14 * Math.max(1, scale)) {
    return 0;
  }

  // Scale objective by (1 + r)^(-n) when r > 0 so huge n never overflows
  const evalScaled = (r: number): { readonly value: number; readonly deriv: number } => {
    if (r > 0 && n * Math.log1p(r) > 50) {
      const log1pr = Math.log1p(r);
      const disc = Math.exp(-n * log1pr);
      const pvFac = -Math.expm1(-n * log1pr) / r;
      const dDisc = (-n * disc) / (1 + r);
      const dPvFac = (-r * dDisc - -Math.expm1(-n * log1pr)) / (r * r);
      const when = 1 + r * timing;
      return {
        value: present + p * when * pvFac + future * disc,
        deriv: p * (timing * pvFac + when * dPvFac) + future * dDisc,
      };
    }
    return tvmResidualAndDeriv(r, n, p, present, future, timing);
  };

  return solveFinancialRoot(
    (r) => evalScaled(r).value,
    (r) => evalScaled(r).deriv,
    g,
    -1,
    scale,
    'rate'
  );
}

/**
 * Cumulative interest paid on a loan between periods `startPeriod` and `endPeriod` inclusive.
 *
 * Evaluated in `O(1)` time via the exact geometric-series closed form of `sum_{k=start}^{end} ipmt(...)`,
 * matching PTC Mathcad `cumint` and Excel `CUMIPMT`.
 *
 * @param rate - Interest rate per compounding period (`rate > -1`)
 * @param nper - Total number of compounding periods (`>= 1`)
 * @param pvValue - Present value / loan principal
 * @param startPeriod - First period in the sum (integer, `1 <= startPeriod <= endPeriod`)
 * @param endPeriod - Last period in the sum (integer, `startPeriod <= endPeriod <= nper`)
 * @param type - Payment timing: `0` end of period (default), `1` beginning of period
 * @returns Cumulative interest paid over `[startPeriod, endPeriod]`
 * @throws `TypeError` when any argument is not a number
 * @throws `RangeError` when periods, `nper`, `rate`, or `type` are out of domain
 *
 * @example
 * ```ts
 * cumint(0.06 / 12, 60, 10000, 1, 60) // => ~-1599.681
 * ```
 */
export function cumint(
  rate: number,
  nper: number,
  pvValue: number,
  startPeriod: number,
  endPeriod: number,
  type: PaymentTiming = 0
): number {
  const r = assertFinanceNumber(rate, 'rate', 'cumint');
  const n = assertFinanceNumber(nper, 'nper', 'cumint');
  const present = assertFinanceNumber(pvValue, 'pv', 'cumint');
  const start = assertFinanceNumber(startPeriod, 'startPeriod', 'cumint');
  const end = assertFinanceNumber(endPeriod, 'endPeriod', 'cumint');
  const t = assertOptionalNumber(type, 0, 'type', 'cumint');

  if (anyFinanceNaN(r, n, present, start, end, t)) return NaN;
  const timing = assertPaymentTiming(t, 'cumint');

  if (
    !Number.isFinite(r) ||
    r <= -1 ||
    !Number.isFinite(n) ||
    n < 1 ||
    !Number.isFinite(present) ||
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 1 ||
    end < start ||
    end > n
  ) {
    throw new RangeError(
      'cumint: requires finite rate > -1, nper >= 1, and integer periods 1 <= start <= end <= nper'
    );
  }

  if (r === 0) return 0;

  const payment = pmt(r, n, present, 0, timing);
  if (timing === 0) {
    const count = end - start + 1;
    const growthStart = compoundFactor(r, start - 1);
    const series = annuityFactor(r, count);
    return normalizeZero(count * payment - (r * present + payment) * growthStart * series);
  }

  // For type = 1, period 1 has zero interest; periods k >= 2 follow shifted geometric series
  const effectiveStart = Math.max(start, 2);
  if (effectiveStart > end) return 0;
  const count = end - effectiveStart + 1;
  const growthStart = compoundFactor(r, effectiveStart - 2);
  const series = annuityFactor(r, count);
  return normalizeZero(
    count * payment - (r * (present + payment) + payment) * growthStart * series
  );
}

/**
 * Cumulative principal paid on a loan between periods `startPeriod` and `endPeriod` inclusive.
 *
 * Evaluated in `O(1)` time, satisfying `cumint(...) + cumprn(...) === (end - start + 1) * pmt(...)`,
 * matching PTC Mathcad `cumprn` and Excel `CUMPRINC`.
 *
 * @param rate - Interest rate per compounding period (`rate > -1`)
 * @param nper - Total number of compounding periods (`>= 1`)
 * @param pvValue - Present value / loan principal
 * @param startPeriod - First period in the sum (integer, `1 <= startPeriod <= endPeriod`)
 * @param endPeriod - Last period in the sum (integer, `startPeriod <= endPeriod <= nper`)
 * @param type - Payment timing: `0` end of period (default), `1` beginning of period
 * @returns Cumulative principal paid over `[startPeriod, endPeriod]`
 * @throws `TypeError` when any argument is not a number
 * @throws `RangeError` when periods, `nper`, `rate`, or `type` are out of domain
 *
 * @example
 * ```ts
 * cumprn(0.06 / 12, 60, 10000, 1, 60) // => -10000
 * ```
 */
export function cumprn(
  rate: number,
  nper: number,
  pvValue: number,
  startPeriod: number,
  endPeriod: number,
  type: PaymentTiming = 0
): number {
  const r = assertFinanceNumber(rate, 'rate', 'cumprn');
  const n = assertFinanceNumber(nper, 'nper', 'cumprn');
  const present = assertFinanceNumber(pvValue, 'pv', 'cumprn');
  const start = assertFinanceNumber(startPeriod, 'startPeriod', 'cumprn');
  const end = assertFinanceNumber(endPeriod, 'endPeriod', 'cumprn');
  const t = assertOptionalNumber(type, 0, 'type', 'cumprn');

  if (anyFinanceNaN(r, n, present, start, end, t)) return NaN;
  const timing = assertPaymentTiming(t, 'cumprn');

  if (
    !Number.isFinite(r) ||
    r <= -1 ||
    !Number.isFinite(n) ||
    n < 1 ||
    !Number.isFinite(present) ||
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 1 ||
    end < start ||
    end > n
  ) {
    throw new RangeError(
      'cumprn: requires finite rate > -1, nper >= 1, and integer periods 1 <= start <= end <= nper'
    );
  }

  const count = end - start + 1;
  const payment = pmt(r, n, present, 0, timing);
  if (r === 0) {
    return normalizeZero(count * payment);
  }

  if (timing === 0) {
    const growthStart = compoundFactor(r, start - 1);
    const series = annuityFactor(r, count);
    return normalizeZero((r * present + payment) * growthStart * series);
  }

  const totalInterest = cumint(r, n, present, start, end, 1);
  return normalizeZero(count * payment - totalInterest);
}

/**
 * Number of compounding periods required for an investment of present value `pv`
 * to grow to future value `fv` at a fixed periodic interest rate `rate` with no interim payments.
 *
 * Matches PTC Mathcad `cnper(rate, pv, fv) = ln(fv / pv) / ln(1 + rate)` (and Excel `PDURATION`),
 * where `pv` and `fv` share the same sign.
 *
 * @param rate - Fixed periodic interest rate (`rate > -1`, `rate !== 0`)
 * @param pvValue - Initial investment / present value (same sign as `fvValue`)
 * @param fvValue - Target future value (same sign as `pvValue`)
 * @returns Number of compounding periods (or `NaN` when `rate <= -1` or `fv / pv <= 0`)
 * @throws `TypeError` when any argument is not a number
 *
 * @example
 * ```ts
 * cnper(0.07, 1000, 2000) // => ~10.244768
 * ```
 */
export function cnper(rate: number, pvValue: number, fvValue: number): number {
  const r = assertFinanceNumber(rate, 'rate', 'cnper');
  const present = assertFinanceNumber(pvValue, 'pv', 'cnper');
  const future = assertFinanceNumber(fvValue, 'fv', 'cnper');

  if (anyFinanceNaN(r, present, future)) return NaN;
  if (r <= -1 || present === 0) return NaN;

  const ratio = future / present;
  if (ratio <= 0 || Number.isNaN(ratio)) return NaN;
  if (ratio === 1) return r === 0 ? NaN : 0;

  // Use log1p((fv - pv) / pv) when fv is close to pv to preserve precision
  const num =
    Math.abs(ratio - 1) < 0.5 && Number.isFinite(present) && Number.isFinite(future)
      ? Math.log1p((future - present) / present)
      : Math.log(ratio);
  return normalizeZero(num / Math.log1p(r));
}

/**
 * Fixed periodic interest rate required for an investment of present value `pv`
 * to grow to future value `fv` over `nper` compounding periods with no interim payments.
 *
 * Matches PTC Mathcad `crate(nper, pv, fv) = (fv / pv)^(1 / nper) - 1` (and Excel `RRI`),
 * using `expm1(log(fv / pv) / nper)` to avoid cancellation near 0.
 *
 * @param nper - Number of compounding periods (`nper !== 0`)
 * @param pvValue - Initial investment / present value (same sign as `fvValue`)
 * @param fvValue - Target future value (same sign as `pvValue`)
 * @returns Fixed periodic compound interest rate (or `NaN` when `nper === 0` or `fv / pv <= 0`)
 * @throws `TypeError` when any argument is not a number
 *
 * @example
 * ```ts
 * crate(10, 1000, 2000) // => ~0.07177346
 * ```
 */
export function crate(nper: number, pvValue: number, fvValue: number): number {
  const n = assertFinanceNumber(nper, 'nper', 'crate');
  const present = assertFinanceNumber(pvValue, 'pv', 'crate');
  const future = assertFinanceNumber(fvValue, 'fv', 'crate');

  if (anyFinanceNaN(n, present, future)) return NaN;
  if (n === 0 || present === 0) return NaN;

  const ratio = future / present;
  if (ratio <= 0 || Number.isNaN(ratio)) return NaN;
  if (ratio === 1) return 0;

  const logRatio =
    Math.abs(ratio - 1) < 0.5 && Number.isFinite(present) && Number.isFinite(future)
      ? Math.log1p((future - present) / present)
      : Math.log(ratio);
  return normalizeZero(Math.expm1(logRatio / n));
}
