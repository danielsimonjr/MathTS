/**
 * Cash-flow valuation (`npv`, `irr`, `mirr`, `fvc`, `fvadj`) and interest-rate
 * conversion (`eff`, `nom`, `EffectiveInterest`) functions matching PTC Mathcad Prime 12
 * and Wolfram Language conventions.
 *
 * @packageDocumentation
 */

import { NumericError } from '@danielsimonjr/mathts-core/internal';
import {
  assertFinanceNumber,
  assertNumberArray,
  assertOptionalNumber,
  anyFinanceNaN,
  normalizeZero,
  solveFinancialRoot,
} from './validation.js';

/**
 * Net present value of a series of regular periodic cash flows discounted at `rate`.
 *
 * Follows the PTC Mathcad / Excel `NPV` convention where `values[0]` occurs at the end
 * of period 1: `npv(rate, v) = sum_{i=0}^{n-1} v[i] / (1 + rate)^(i + 1)`.
 * Evaluated via Horner's method for numerical stability.
 *
 * @param rate - Discount rate per period (`rate !== -1`)
 * @param values - Sequence of periodic cash flows (empty array yields `0`)
 * @returns Net present value
 * @throws `TypeError` when `rate` is not a number or `values` is not a numeric array
 *
 * @example
 * ```ts
 * npv(0.1, [-1000, 500, 600, 400]) // => ~228.1265
 * ```
 */
export function npv(rate: number, values: readonly number[] | Float64Array): number {
  const r = assertFinanceNumber(rate, 'rate', 'npv');
  const flows = assertNumberArray(values, 'values', 'npv');

  if (Number.isNaN(r)) return NaN;
  for (let i = 0; i < flows.length; i++) {
    if (Number.isNaN(flows[i])) return NaN;
  }
  if (flows.length === 0) return 0;
  if (r === -1) return NaN;

  const inv = 1 / (1 + r);
  let acc = 0;
  for (let i = flows.length - 1; i >= 0; i--) {
    acc = (acc + flows[i]) * inv;
  }
  return normalizeZero(acc);
}

/**
 * Future value of a series of regular periodic cash flows earning fixed periodic interest `rate`.
 *
 * Matches PTC Mathcad `fvc(rate, v) = sum_{i=0}^{n-1} v[i] * (1 + rate)^(n - 1 - i)`,
 * satisfying `fvc(rate, v) === npv(rate, v) * (1 + rate)^n` and `fvc(r, [c, ..., c]) === -fv(r, n, c)`.
 *
 * @param rate - Periodic interest rate
 * @param values - Sequence of periodic cash flows (empty array yields `0`)
 * @returns Future value at the end of the final period
 * @throws `TypeError` when `rate` is not a number or `values` is not a numeric array
 *
 * @example
 * ```ts
 * fvc(0.05, [100, 100, 100]) // => 315.25
 * ```
 */
export function fvc(rate: number, values: readonly number[] | Float64Array): number {
  const r = assertFinanceNumber(rate, 'rate', 'fvc');
  const flows = assertNumberArray(values, 'values', 'fvc');

  if (Number.isNaN(r)) return NaN;
  for (let i = 0; i < flows.length; i++) {
    if (Number.isNaN(flows[i])) return NaN;
  }
  if (flows.length === 0) return 0;

  const factor = 1 + r;
  let acc = 0;
  for (let i = 0; i < flows.length; i++) {
    acc = acc * factor + flows[i];
  }
  return normalizeZero(acc);
}

/**
 * Future value of an initial principal after applying a schedule of compound periodic interest rates.
 *
 * Matches PTC Mathcad `fvadj(principal, schedule)` and Excel `FVSCHEDULE`:
 * `principal * prod_{i=0}^{n-1} (1 + schedule[i])`. Uses `exp(sum(log1p(r_i)))` when all
 * rates exceed `-1` so long schedules of small rates avoid accumulated rounding loss.
 *
 * @param principal - Initial principal amount
 * @param schedule - Array of periodic interest rates (empty array returns `principal`)
 * @returns Compounded future value
 * @throws `TypeError` when `principal` is not a number or `schedule` is not a numeric array
 *
 * @example
 * ```ts
 * fvadj(1000, [0.05, 0.06, 0.04]) // => 1157.52
 * ```
 */
export function fvadj(principal: number, schedule: readonly number[] | Float64Array): number {
  const p = assertFinanceNumber(principal, 'principal', 'fvadj');
  const rates = assertNumberArray(schedule, 'schedule', 'fvadj');

  if (Number.isNaN(p)) return NaN;
  let allAboveNeg1 = true;
  for (let i = 0; i < rates.length; i++) {
    const ri = rates[i];
    if (Number.isNaN(ri)) return NaN;
    if (ri <= -1) allAboveNeg1 = false;
  }
  if (rates.length === 0) return normalizeZero(p);

  if (allAboveNeg1 && Number.isFinite(p)) {
    let sumLog = 0;
    for (let i = 0; i < rates.length; i++) {
      sumLog += Math.log1p(rates[i]);
    }
    return normalizeZero(p * Math.exp(sumLog));
  }

  let acc = p;
  for (let i = 0; i < rates.length; i++) {
    acc *= 1 + rates[i];
  }
  return normalizeZero(acc);
}

/**
 * Internal rate of return for a series of regular periodic cash flows.
 *
 * Finds `r > -1` solving `sum_{i=0}^{n-1} values[i] / (1 + r)^i = 0` using safeguarded
 * Newton-Raphson with overflow-free polynomial scaling and bracketed Brent fallback.
 * Throws a `NumericError` when `values` lacks a sign change or has no real root in `(-1, Inf)`.
 *
 * @param values - Sequence of at least two periodic cash flows (must include both positive and negative values)
 * @param guess - Initial rate estimate (default `0.1`)
 * @returns Internal rate of return per period (`r > -1`)
 * @throws `TypeError` when `values` is not a numeric array or `guess` is not a number
 * @throws `RangeError` when fewer than 2 cash flows are supplied or any finite input is infinite
 * @throws `NumericError` when cash flows do not change sign or no real IRR exists
 *
 * @example
 * ```ts
 * irr([-1000, 400, 400, 400]) // => ~0.097010257
 * ```
 */
export function irr(values: readonly number[] | Float64Array, guess = 0.1): number {
  const flows = assertNumberArray(values, 'values', 'irr');
  const g = assertOptionalNumber(guess, 0.1, 'guess', 'irr');

  if (Number.isNaN(g)) return NaN;
  let hasNaNFlow = false;
  let hasNonFinite = false;
  let hasPos = false;
  let hasNeg = false;
  let scale = 0;

  for (let i = 0; i < flows.length; i++) {
    const v = flows[i];
    if (Number.isNaN(v)) {
      hasNaNFlow = true;
    } else if (!Number.isFinite(v)) {
      hasNonFinite = true;
    } else {
      if (v > 0) hasPos = true;
      if (v < 0) hasNeg = true;
      scale += Math.abs(v);
    }
  }

  if (hasNaNFlow) return NaN;
  if (flows.length < 2) {
    throw new RangeError('irr: values must contain at least 2 cash flows');
  }
  if (hasNonFinite || !Number.isFinite(g)) {
    throw new RangeError('irr: cash flows and guess must be finite numbers');
  }
  if (!hasPos || !hasNeg) {
    throw new NumericError({
      reason: 'convergence',
      message: 'irr: cash flows must contain at least one positive and one negative value',
    });
  }

  // Exact check at r = 0
  let sum0 = 0;
  for (let i = 0; i < flows.length; i++) sum0 += flows[i];
  if (Math.abs(sum0) <= 1e-14 * Math.max(1, scale)) {
    return 0;
  }

  // Overflow-free Horner evaluation:
  // For r >= 0, u = 1 / (1 + r) in (0, 1], evaluate sum v_i u^i.
  // For -1 < r < 0, w = 1 + r in (0, 1), evaluate sum v_i w^(n - 1 - i).
  const n = flows.length;
  const evalObj = (r: number): number => {
    if (r >= 0) {
      const u = 1 / (1 + r);
      let acc = 0;
      for (let i = n - 1; i >= 0; i--) {
        acc = acc * u + flows[i];
      }
      return acc;
    }
    const w = 1 + r;
    let acc = 0;
    for (let i = 0; i < n; i++) {
      acc = acc * w + flows[i];
    }
    return acc;
  };

  const evalDeriv = (r: number): number => {
    if (r >= 0) {
      const u = 1 / (1 + r);
      let dpdu = 0;
      for (let i = n - 1; i >= 1; i--) {
        dpdu = dpdu * u + i * flows[i];
      }
      return -dpdu * u * u;
    }
    const w = 1 + r;
    let dqdw = 0;
    for (let i = 0; i < n - 1; i++) {
      dqdw = dqdw * w + (n - 1 - i) * flows[i];
    }
    return dqdw;
  };

  return solveFinancialRoot(evalObj, evalDeriv, g, -1, scale, 'irr');
}

/**
 * Modified internal rate of return (MIRR) accounting for separate financing and reinvestment rates.
 *
 * Computes `((-FV(reinvestRate, positiveFlows)) / PV(financeRate, negativeFlows))^(1 / (n - 1)) - 1`
 * using `expm1`/`log`, matching PTC Mathcad `mirr`, Excel `MIRR`, and `numpy_financial.mirr`.
 *
 * @param values - Sequence of at least two periodic cash flows (must include both positive and negative values)
 * @param financeRate - Periodic financing rate applied to negative cash flows (`> -1`)
 * @param reinvestRate - Periodic reinvestment rate applied to positive cash flows (`> -1`)
 * @returns Modified internal rate of return per period
 * @throws `TypeError` when `values` is not a numeric array or rates are not numbers
 * @throws `RangeError` when fewer than 2 cash flows are supplied or a rate is `<= -1` / infinite
 * @throws `NumericError` when cash flows lack either a positive or a negative entry
 *
 * @example
 * ```ts
 * mirr([-120000, 39000, 30000, 21000, 37000, 46000], 0.1, 0.12) // => ~0.126094
 * ```
 */
export function mirr(
  values: readonly number[] | Float64Array,
  financeRate: number,
  reinvestRate: number
): number {
  const flows = assertNumberArray(values, 'values', 'mirr');
  const fin = assertFinanceNumber(financeRate, 'financeRate', 'mirr');
  const reinv = assertFinanceNumber(reinvestRate, 'reinvestRate', 'mirr');

  if (anyFinanceNaN(fin, reinv)) return NaN;
  for (let i = 0; i < flows.length; i++) {
    if (Number.isNaN(flows[i])) return NaN;
  }

  const n = flows.length;
  if (n < 2) {
    throw new RangeError('mirr: values must contain at least 2 cash flows');
  }
  if (!Number.isFinite(fin) || fin <= -1 || !Number.isFinite(reinv) || reinv <= -1) {
    throw new RangeError('mirr: financeRate and reinvestRate must be finite numbers > -1');
  }

  let pvNeg = 0;
  let fvPos = 0;
  const invFin = 1 / (1 + fin);
  const growReinv = 1 + reinv;

  // Horner evaluation of pvNeg = sum_{v_i < 0} v_i / (1 + fin)^i
  for (let i = n - 1; i >= 0; i--) {
    const v = flows[i];
    if (!Number.isFinite(v)) {
      throw new RangeError('mirr: cash flows must be finite numbers');
    }
    pvNeg = pvNeg * invFin + (v < 0 ? v : 0);
  }
  // Horner evaluation of fvPos = sum_{v_i > 0} v_i * (1 + reinv)^(n - 1 - i)
  for (let i = 0; i < n; i++) {
    const v = flows[i];
    fvPos = fvPos * growReinv + (v > 0 ? v : 0);
  }

  if (pvNeg === 0 || fvPos === 0) {
    throw new NumericError({
      reason: 'convergence',
      message: 'mirr: cash flows must contain at least one positive and one negative value',
    });
  }

  return normalizeZero(Math.expm1(Math.log(-fvPos / pvNeg) / (n - 1)));
}

/**
 * Effective annual interest rate (EAR / APY) from a nominal annual rate and compounding frequency.
 *
 * Computes `(1 + nominalRate / npery)^npery - 1 = expm1(npery * log1p(nominalRate / npery))`,
 * matching PTC Mathcad `eff(rate, npery)` and Excel `EFFECT`. Supports `npery = Infinity`
 * for continuous compounding (`expm1(nominalRate)`).
 *
 * @param nominalRate - Nominal annual interest rate
 * @param npery - Number of compounding periods per year (`> 0`, or `Infinity` for continuous)
 * @returns Effective annual interest rate
 * @throws `TypeError` when any argument is not a number
 * @throws `RangeError` when `npery <= 0`
 *
 * @example
 * ```ts
 * eff(0.06, 12) // => ~0.06167781186449828
 * ```
 */
export function eff(nominalRate: number, npery: number): number {
  const r = assertFinanceNumber(nominalRate, 'nominalRate', 'eff');
  const m = assertFinanceNumber(npery, 'npery', 'eff');

  if (anyFinanceNaN(r, m)) return NaN;
  if (m <= 0) {
    throw new RangeError('eff: npery must be positive');
  }
  if (m === Infinity) {
    return normalizeZero(Math.expm1(r));
  }
  const perRate = r / m;
  if (perRate <= -1) {
    return perRate === -1 ? -1 : NaN;
  }
  return normalizeZero(Math.expm1(m * Math.log1p(perRate)));
}

/**
 * Nominal annual interest rate from an effective annual rate and compounding frequency.
 *
 * Computes `npery * ((1 + effectiveRate)^(1 / npery) - 1) = npery * expm1(log1p(effectiveRate) / npery)`,
 * matching PTC Mathcad `nom(rate, npery)` and Excel `NOMINAL`. Exact inverse of `eff`.
 * Supports `npery = Infinity` for continuous compounding (`log1p(effectiveRate)`).
 *
 * @param effectiveRate - Effective annual interest rate (`> -1`)
 * @param npery - Number of compounding periods per year (`> 0`, or `Infinity` for continuous)
 * @returns Nominal annual interest rate
 * @throws `TypeError` when any argument is not a number
 * @throws `RangeError` when `npery <= 0`
 *
 * @example
 * ```ts
 * nom(0.06167781186449828, 12) // => ~0.06
 * ```
 */
export function nom(effectiveRate: number, npery: number): number {
  const r = assertFinanceNumber(effectiveRate, 'effectiveRate', 'nom');
  const m = assertFinanceNumber(npery, 'npery', 'nom');

  if (anyFinanceNaN(r, m)) return NaN;
  if (m <= 0) {
    throw new RangeError('nom: npery must be positive');
  }
  if (r <= -1) {
    return r === -1 ? (m === Infinity ? -Infinity : -m) : NaN;
  }
  if (m === Infinity) {
    return normalizeZero(Math.log1p(r));
  }
  return normalizeZero(m * Math.expm1(Math.log1p(r) / m));
}

/**
 * Wolfram-compatible effective interest rate conversion (`EffectiveInterest`).
 *
 * Converts a nominal interest rate (or rate schedule) compounded at time interval `q`
 * into an effective rate per unit period:
 * - `EffectiveInterest(r, q)` with `q > 0`: `(1 + r * q)^(1 / q) - 1`
 *   (e.g., `q = 1 / 12` for monthly compounding, `q = 1 / 4` for quarterly).
 * - `EffectiveInterest(r, 0)`: continuous compounding `exp(r) - 1`.
 * - `EffectiveInterest(r)` (scalar, `q` omitted): returns `r` (`q = 1`).
 * - `EffectiveInterest([r1, r2, ...])` (schedule, `q` omitted): compounded average growth rate
 *   (CAGR) `(prod(1 + r_i))^(1 / n) - 1`.
 * - `EffectiveInterest([r1, r2, ...], q)` (schedule with `q`): element-wise effective rates.
 *
 * @param rateSpec - Nominal interest rate scalar or schedule of periodic rates
 * @param compoundingInterval - Compounding time interval `q >= 0` (`0` = continuous; omitted = `1` for scalar or CAGR for array)
 * @returns Effective interest rate (or array of effective rates when given a schedule and `compoundingInterval`)
 * @throws `TypeError` when `rateSpec` is neither a number nor a numeric array, or `compoundingInterval` is not a number
 * @throws `RangeError` when `compoundingInterval < 0` or an empty rate schedule is given for CAGR
 *
 * @example
 * ```ts
 * EffectiveInterest(0.06, 1 / 12)     // => ~0.06167781186449828
 * EffectiveInterest(0.06, 0)          // => expm1(0.06)
 * EffectiveInterest([0.05, 0.10])     // => sqrt(1.05 * 1.10) - 1
 * ```
 */
export function EffectiveInterest(rateSpec: number, compoundingInterval?: number): number;
/**
 * Computes the compounded average growth rate (CAGR) of a periodic rate schedule.
 *
 * @param rateSpec - Non-empty array of periodic interest rates
 * @returns Compounded average growth rate per period
 */
export function EffectiveInterest(rateSpec: readonly number[] | Float64Array): number;
/**
 * Converts each nominal rate in a schedule using compounding interval `q`.
 *
 * @param rateSpec - Array of nominal interest rates
 * @param compoundingInterval - Compounding interval `q >= 0` (`0` = continuous)
 * @returns Array of effective rates per unit period
 */
export function EffectiveInterest(
  rateSpec: readonly number[] | Float64Array,
  compoundingInterval: number
): number[];
export function EffectiveInterest(
  rateSpec: number | readonly number[] | Float64Array,
  compoundingInterval?: number
): number | number[] {
  const convertOne = (r: number, q: number): number => {
    if (anyFinanceNaN(r, q)) return NaN;
    if (q < 0) {
      throw new RangeError('EffectiveInterest: compoundingInterval must be >= 0');
    }
    if (q === 0) {
      return normalizeZero(Math.expm1(r));
    }
    if (q === Infinity) return NaN;
    const rq = r * q;
    if (rq <= -1) {
      return rq === -1 ? -1 : NaN;
    }
    return normalizeZero(Math.expm1(Math.log1p(rq) / q));
  };

  if (typeof rateSpec === 'number') {
    if (compoundingInterval === undefined) {
      return normalizeZero(rateSpec);
    }
    const q = assertFinanceNumber(compoundingInterval, 'compoundingInterval', 'EffectiveInterest');
    return convertOne(rateSpec, q);
  }

  const rates = assertNumberArray(rateSpec, 'rateSpec', 'EffectiveInterest');
  if (compoundingInterval !== undefined) {
    const q = assertFinanceNumber(compoundingInterval, 'compoundingInterval', 'EffectiveInterest');
    if (!Number.isNaN(q) && q < 0) {
      throw new RangeError('EffectiveInterest: compoundingInterval must be >= 0');
    }
    return rates.map((r) => convertOne(r, q));
  }

  if (rates.length === 0) {
    throw new RangeError('EffectiveInterest: rate schedule must not be empty');
  }
  let sumLog = 0;
  for (let i = 0; i < rates.length; i++) {
    const ri = rates[i];
    if (Number.isNaN(ri)) return NaN;
    if (ri <= -1) return ri === -1 ? -1 : NaN;
    sumLog += Math.log1p(ri);
  }
  return normalizeZero(Math.expm1(sumLog / rates.length));
}
