/**
 * Wolfram-compatible structured cashflow and annuity builders (`Annuity`, `AnnuityDue`,
 * `Cashflow`) and time-value evaluator (`TimeValue`).
 *
 * Sign convention:
 * Matches Wolfram Language — positive cash flows produce positive time values.
 *
 * @packageDocumentation
 */

import { yearFractionBetween } from './calendar.js';
import {
  assertFinanceNumber,
  assertNumberArray,
  compoundFactor,
  gaussLegendreIntegrate,
  anyFinanceNaN,
  isDateLike,
  normalizeZero,
  parseUtcDate,
  utcPartsToDate,
} from './validation.js';
import type { FinanceDateInput } from './validation.js';

/** Payment specification for `Annuity` / `AnnuityDue`: constant amount or function of time. */
export type AnnuityPayment = number | ((time: number) => number);

/**
 * Payment argument accepted by `Annuity` and `AnnuityDue`:
 * either a payment amount/function `p`, or Wolfram's `[p, [initialPayment, finalPayment]]`.
 */
export type AnnuityPaymentInput =
  AnnuityPayment | readonly [AnnuityPayment, readonly [number, number]];

/** Structured representation of a Wolfram ordinary annuity (`Annuity`). */
export interface AnnuitySpec {
  /** Discriminant tag `'Annuity'`. */
  readonly kind: 'Annuity';
  /** Periodic payment amount or time-dependent payment function. */
  readonly payment: AnnuityPayment;
  /** Total duration `t` (`> 0`, or `Infinity` for a perpetuity). */
  readonly periods: number;
  /** Time interval `q` between payments (`> 0` discrete, `0` continuous). */
  readonly interval: number;
  /** Optional lump-sum payment at `t = 0`. */
  readonly initialPayment: number;
  /** Optional lump-sum payment at `t = periods`. */
  readonly finalPayment: number;
}

/** Structured representation of a Wolfram annuity due (`AnnuityDue`). */
export interface AnnuityDueSpec {
  /** Discriminant tag `'AnnuityDue'`. */
  readonly kind: 'AnnuityDue';
  /** Periodic payment amount or time-dependent payment function. */
  readonly payment: AnnuityPayment;
  /** Total duration `t` (`> 0`, or `Infinity` for a perpetuity due). */
  readonly periods: number;
  /** Time interval `q` between payments (`> 0` discrete, `0` continuous). */
  readonly interval: number;
  /** Optional lump-sum payment at `t = 0`. */
  readonly initialPayment: number;
  /** Optional lump-sum payment at `t = periods`. */
  readonly finalPayment: number;
}

/** A single timed cash-flow entry inside a `CashflowSpec`. */
export interface CashflowEntry {
  /** Occurrence time (numeric period offset or UTC `Date`). */
  readonly time: number | Date;
  /** Cash-flow amount at `time`. */
  readonly amount: number;
}

/** Structured representation of a Wolfram cash-flow schedule (`Cashflow`). */
export interface CashflowSpec {
  /** Discriminant tag `'Cashflow'`. */
  readonly kind: 'Cashflow';
  /** Ordered sequence of timed cash flows. */
  readonly flows: readonly CashflowEntry[];
}

/** Any financial cashflow/annuity instrument or lump sum accepted by `TimeValue`. */
export type TimeValueInstrument = number | AnnuitySpec | AnnuityDueSpec | CashflowSpec;

/** Interest rate specification accepted by `TimeValue`: scalar, rate schedule, or force of interest. */
export type TimeValueRate = number | readonly number[] | Float64Array | ((time: number) => number);

/**
 * Valuation time argument for `TimeValue`:
 * a numeric time `t`, a calendar date, or a `[valuationTime, referenceTime]` tuple
 * matching Wolfram's `TimeValue[s, i, {t, t1}]`.
 */
export type TimeValueTimeInput =
  | number
  | FinanceDateInput
  | readonly [number, number]
  | readonly [FinanceDateInput, FinanceDateInput];

function isPaymentFn(value: unknown): value is (time: number) => number {
  return typeof value === 'function';
}

function parseAnnuityPaymentInput(
  paymentInput: unknown,
  fnName: string
): {
  readonly payment: AnnuityPayment;
  readonly initialPayment: number;
  readonly finalPayment: number;
} {
  if (typeof paymentInput === 'number') {
    return {
      payment: paymentInput,
      initialPayment: 0,
      finalPayment: 0,
    };
  }
  if (isPaymentFn(paymentInput)) {
    return {
      payment: paymentInput,
      initialPayment: 0,
      finalPayment: 0,
    };
  }
  if (Array.isArray(paymentInput) && paymentInput.length === 2) {
    const [base, endpoints] = paymentInput;
    if (typeof base !== 'number' && !isPaymentFn(base)) {
      throw new TypeError(`${fnName}: payment must be a number or function`);
    }
    if (
      !Array.isArray(endpoints) ||
      endpoints.length !== 2 ||
      typeof endpoints[0] !== 'number' ||
      typeof endpoints[1] !== 'number'
    ) {
      throw new TypeError(
        `${fnName}: endpoint payments must be a [initialPayment, finalPayment] pair`
      );
    }
    return {
      payment: base,
      initialPayment: endpoints[0],
      finalPayment: endpoints[1],
    };
  }
  throw new TypeError(
    `${fnName}: expected payment to be a number, function, or [payment, [initial, final]]`
  );
}

function validateAnnuityParams(
  kind: 'Annuity' | 'AnnuityDue',
  paymentInput: AnnuityPaymentInput,
  periods: number,
  interval: number
): {
  readonly payment: AnnuityPayment;
  readonly periods: number;
  readonly interval: number;
  readonly initialPayment: number;
  readonly finalPayment: number;
} {
  const { payment, initialPayment, finalPayment } = parseAnnuityPaymentInput(paymentInput, kind);
  const t = assertFinanceNumber(periods, 'periods', kind);
  const q = assertFinanceNumber(interval, 'interval', kind);

  if (!Number.isNaN(t) && t < 0) {
    throw new RangeError(`${kind}: periods must be >= 0 (or Infinity for a perpetuity)`);
  }
  if (!Number.isNaN(q) && (q < 0 || !Number.isFinite(q))) {
    throw new RangeError(`${kind}: interval must be a finite number >= 0`);
  }

  return { payment, periods: t, interval: q, initialPayment, finalPayment };
}

/**
 * Constructs a Wolfram-style ordinary annuity descriptor (`Annuity`).
 *
 * Payments occur at the end of each payment interval: `q, 2q, ..., t`.
 * Supports fixed payments, time-dependent payment functions `(time) => amount`,
 * boundary lump sums `[p, [pInitial, pFinal]]`, perpetuities (`periods = Infinity`),
 * and continuous payment streams (`interval = 0`).
 *
 * @param payment - Payment amount, payment function, or `[payment, [initialPayment, finalPayment]]`
 * @param periods - Total duration `t >= 0` (or `Infinity` for a perpetuity)
 * @param interval - Payment spacing `q >= 0` (default `1`; `0` = continuous)
 * @returns Frozen `AnnuitySpec` descriptor for use with `TimeValue` or `Cashflow`
 * @throws `TypeError` when arguments have invalid types
 * @throws `RangeError` when `periods < 0` or `interval < 0` / non-finite
 *
 * @example
 * ```ts
 * TimeValue(Annuity(1000, 10), 0.06, 0) // => ~7360.087
 * ```
 */
export function Annuity(payment: AnnuityPaymentInput, periods: number, interval = 1): AnnuitySpec {
  const fields = validateAnnuityParams('Annuity', payment, periods, interval);
  return Object.freeze({ kind: 'Annuity', ...fields });
}

/**
 * Constructs a Wolfram-style annuity-due descriptor (`AnnuityDue`).
 *
 * Identical to `Annuity`, except payments occur at the beginning of each interval:
 * `0, q, 2q, ..., t - q` (and `periods = Infinity` is a perpetuity due starting at `t = 0`).
 *
 * @param payment - Payment amount, payment function, or `[payment, [initialPayment, finalPayment]]`
 * @param periods - Total duration `t >= 0` (or `Infinity` for a perpetuity due)
 * @param interval - Payment spacing `q >= 0` (default `1`; `0` = continuous)
 * @returns Frozen `AnnuityDueSpec` descriptor for use with `TimeValue` or `Cashflow`
 * @throws `TypeError` when arguments have invalid types
 * @throws `RangeError` when `periods < 0` or `interval < 0` / non-finite
 *
 * @example
 * ```ts
 * TimeValue(AnnuityDue(1000, 10), 0.06, 0) // => ~7801.692
 * ```
 */
export function AnnuityDue(
  payment: AnnuityPaymentInput,
  periods: number,
  interval = 1
): AnnuityDueSpec {
  const fields = validateAnnuityParams('AnnuityDue', payment, periods, interval);
  return Object.freeze({ kind: 'AnnuityDue', ...fields });
}

function isAnnuityObject(value: unknown): value is AnnuitySpec | AnnuityDueSpec {
  if (typeof value !== 'object' || value === null) return false;
  const kind = Reflect.get(value, 'kind');
  return kind === 'Annuity' || kind === 'AnnuityDue';
}

function isCashflowObject(value: unknown): value is CashflowSpec {
  if (typeof value !== 'object' || value === null) return false;
  return Reflect.get(value, 'kind') === 'Cashflow' && Array.isArray(Reflect.get(value, 'flows'));
}

/** Number of discrete payments `floor(periods / interval)` with floating-point tolerance. */
function discretePaymentCount(periods: number, interval: number): number {
  const raw = periods / interval;
  const nearest = Math.round(raw);
  if (Math.abs(raw - nearest) <= 1e-11 * Math.max(1, nearest)) {
    return nearest;
  }
  return Math.floor(raw);
}

/**
 * Constructs a Wolfram-style cash-flow schedule descriptor (`Cashflow`).
 *
 * Accepts:
 * - A numeric array `[c0, c1, c2, ...]` (equivalent to `[[0, c0], [1, c1], [2, c2], ...]`).
 * - An array of `[time, amount]` pairs where `time` is a number or calendar date.
 * - A finite discrete `AnnuitySpec` or `AnnuityDueSpec` (expands it into explicit timed cash flows).
 *
 * @param input - Cash-flow amounts, `[time, amount]` pairs, or an `Annuity` / `AnnuityDue` descriptor
 * @returns Frozen `CashflowSpec` descriptor for use with `TimeValue`
 * @throws `TypeError` when `input` or any element has an invalid type
 * @throws `RangeError` when expanding an infinite/continuous annuity or invalid calendar date
 *
 * @example
 * ```ts
 * Cashflow([-1000, 500, 600])
 * Cashflow([[0, -1000], [1.5, 600], [3, 700]])
 * Cashflow(Annuity(100, 3))
 * ```
 */
export function Cashflow(
  input:
    | readonly number[]
    | Float64Array
    | readonly (readonly [number | FinanceDateInput, number])[]
    | AnnuitySpec
    | AnnuityDueSpec
): CashflowSpec {
  if (isAnnuityObject(input)) {
    if (!Number.isFinite(input.periods)) {
      throw new RangeError('Cashflow: cannot expand an infinite annuity (perpetuity)');
    }
    if (input.interval <= 0 || !Number.isFinite(input.interval)) {
      throw new RangeError('Cashflow: cannot expand a continuous annuity (interval must be > 0)');
    }
    const n = discretePaymentCount(input.periods, input.interval);
    if (n > 1_000_000) {
      throw new RangeError('Cashflow: annuity expansion exceeds 1,000,000 payments');
    }
    const entries: CashflowEntry[] = [];
    if (input.initialPayment !== 0) {
      entries.push(Object.freeze({ time: 0, amount: input.initialPayment }));
    }
    const isDue = input.kind === 'AnnuityDue';
    for (let k = 1; k <= n; k++) {
      const t = isDue ? (k - 1) * input.interval : k * input.interval;
      const amt = typeof input.payment === 'function' ? input.payment(t) : input.payment;
      entries.push(Object.freeze({ time: t, amount: amt }));
    }
    if (input.finalPayment !== 0) {
      entries.push(Object.freeze({ time: input.periods, amount: input.finalPayment }));
    }
    return Object.freeze({ kind: 'Cashflow', flows: Object.freeze(entries) });
  }

  if (input instanceof Float64Array) {
    const entries: CashflowEntry[] = Array.from(input, (amount, idx) =>
      Object.freeze({ time: idx, amount })
    );
    return Object.freeze({ kind: 'Cashflow', flows: Object.freeze(entries) });
  }

  if (!Array.isArray(input)) {
    throw new TypeError(
      'Cashflow: expected an array of numbers, [time, amount] pairs, or an Annuity/AnnuityDue'
    );
  }

  const entries: CashflowEntry[] = [];
  for (let i = 0; i < input.length; i++) {
    const item: unknown = input[i];
    if (typeof item === 'number') {
      entries.push(Object.freeze({ time: i, amount: item }));
    } else if (Array.isArray(item) && item.length === 2) {
      const rawTime: unknown = item[0];
      const rawAmount: unknown = item[1];
      const amount = assertFinanceNumber(rawAmount, `flows[${i}][1]`, 'Cashflow');
      if (typeof rawTime === 'number') {
        entries.push(Object.freeze({ time: rawTime, amount }));
      } else if (isDateLike(rawTime)) {
        const parts = parseUtcDate(rawTime, `flows[${i}][0]`, 'Cashflow');
        entries.push(Object.freeze({ time: utcPartsToDate(parts), amount }));
      } else {
        throw new TypeError(`Cashflow: flows[${i}][0] must be a number or date`);
      }
    } else {
      throw new TypeError(
        `Cashflow: element at index ${i} must be a number or [time, amount] pair`
      );
    }
  }

  return Object.freeze({ kind: 'Cashflow', flows: Object.freeze(entries) });
}

/**
 * Computes the accumulation factor from time `tFrom` to `tTo` under a scalar effective rate,
 * piecewise-constant unit-period rate schedule, or continuous force-of-interest function.
 */
function accumulationFactor(rate: TimeValueRate, tFrom: number, tTo: number): number {
  if (tFrom === tTo) {
    if (typeof rate === 'number' && (Number.isNaN(rate) || rate <= -1)) {
      return NaN;
    }
    return 1;
  }

  if (typeof rate === 'number') {
    if (Number.isNaN(rate) || rate <= -1) return NaN;
    return compoundFactor(rate, tTo - tFrom);
  }

  if (typeof rate === 'function') {
    // Force of interest delta(u): exp(integral_{tFrom}^{tTo} delta(u) du)
    const integral = gaussLegendreIntegrate(rate, tFrom, tTo, 16);
    return Math.exp(integral);
  }

  // Rate schedule [r0, r1, ..., r_{m-1}] over unit intervals [0, 1), [1, 2), ..., with r_{m-1} extending past m
  const sched = assertNumberArray(rate, 'rate', 'TimeValue');
  if (sched.length === 0) {
    throw new RangeError('TimeValue: interest rate schedule must not be empty');
  }
  for (let i = 0; i < sched.length; i++) {
    if (Number.isNaN(sched[i]) || sched[i] <= -1) return NaN;
  }

  const sign = tTo >= tFrom ? 1 : -1;
  const a = sign > 0 ? tFrom : tTo;
  const b = sign > 0 ? tTo : tFrom;

  let logGrowth = 0;
  let cur = a;
  while (cur < b) {
    const idx = cur < 0 ? 0 : Math.min(Math.floor(cur), sched.length - 1);
    const nextEdge =
      cur < 0 ? Math.min(b, 0) : idx < sched.length - 1 ? Math.min(b, Math.floor(cur) + 1) : b;
    const dt = nextEdge - cur;
    logGrowth += dt * Math.log1p(sched[idx]);
    cur = nextEdge;
  }
  return Math.exp(sign * logGrowth);
}

/** Evaluates a numeric `Annuity` or `AnnuityDue` at valuation time `tVal` with reference point `tRef`. */
function evaluateAnnuity(
  spec: AnnuitySpec | AnnuityDueSpec,
  rate: TimeValueRate,
  tVal: number,
  tRef: number
): number {
  const isDue = spec.kind === 'AnnuityDue';
  const { payment, periods, interval, initialPayment, finalPayment } = spec;

  if (
    anyFinanceNaN(periods, interval, initialPayment, finalPayment, tVal, tRef) ||
    (typeof payment === 'number' && Number.isNaN(payment))
  ) {
    return NaN;
  }

  // Constant scalar rate fast path (closed forms for discrete, continuous, and perpetuities)
  if (typeof rate === 'number') {
    if (Number.isNaN(rate) || rate <= -1) return NaN;

    if (typeof payment === 'number') {
      // Continuous payment stream (interval === 0)
      if (interval === 0) {
        const delta = Math.log1p(rate);
        let v0: number;
        if (periods === Infinity) {
          if (rate <= 0) {
            return payment === 0 ? initialPayment : payment > 0 ? Infinity : -Infinity;
          }
          v0 = payment / delta + initialPayment;
        } else if (rate === 0) {
          v0 = payment * periods + initialPayment + finalPayment;
        } else {
          v0 =
            (payment * -Math.expm1(-delta * periods)) / delta +
            initialPayment +
            finalPayment * Math.exp(-delta * periods);
        }
        return normalizeZero(v0 * compoundFactor(rate, tVal - tRef));
      }

      // Discrete constant-payment annuity or perpetuity
      if (periods === Infinity) {
        if (rate <= 0) {
          return payment === 0 ? initialPayment : payment > 0 ? Infinity : -Infinity;
        }
        const rq = Math.expm1(interval * Math.log1p(rate));
        const base = isDue ? (payment * compoundFactor(rate, interval)) / rq : payment / rq;
        return normalizeZero((base + initialPayment) * compoundFactor(rate, tVal - tRef));
      }

      const n = discretePaymentCount(periods, interval);
      let v0 = initialPayment + finalPayment * compoundFactor(rate, -periods);
      if (n > 0) {
        if (rate === 0) {
          v0 += payment * n;
        } else {
          const log1pr = Math.log1p(rate);
          const rq = Math.expm1(interval * log1pr);
          const pvSeries = (payment * -Math.expm1(-n * interval * log1pr)) / rq;
          v0 += isDue ? pvSeries * Math.exp(interval * log1pr) : pvSeries;
        }
      }
      return normalizeZero(v0 * compoundFactor(rate, tVal - tRef));
    }

    // Functional payment stream with constant scalar rate
    if (!Number.isFinite(periods)) {
      throw new RangeError('TimeValue: functional annuities require finite periods');
    }
    if (interval === 0) {
      const log1pr = Math.log1p(rate);
      const pvStream = gaussLegendreIntegrate(
        (u) => payment(u) * Math.exp((tVal - tRef - u) * log1pr),
        0,
        periods,
        16
      );
      const endTerms =
        initialPayment * compoundFactor(rate, tVal - tRef) +
        finalPayment * compoundFactor(rate, tVal - tRef - periods);
      return normalizeZero(pvStream + endTerms);
    }

    const n = discretePaymentCount(periods, interval);
    let total =
      initialPayment * compoundFactor(rate, tVal - tRef) +
      finalPayment * compoundFactor(rate, tVal - tRef - periods);
    for (let k = 1; k <= n; k++) {
      const tk = isDue ? (k - 1) * interval : k * interval;
      total += payment(tk) * compoundFactor(rate, tVal - tRef - tk);
    }
    return normalizeZero(total);
  }

  // Non-scalar rate (schedule or force of interest function)
  if (!Number.isFinite(periods)) {
    throw new RangeError('TimeValue: non-constant interest rates require finite annuity periods');
  }
  if (interval === 0) {
    const pvStream = gaussLegendreIntegrate(
      (u) => {
        const amt = typeof payment === 'function' ? payment(u) : payment;
        return amt * accumulationFactor(rate, tRef + u, tVal);
      },
      0,
      periods,
      16
    );
    const endTerms =
      initialPayment * accumulationFactor(rate, tRef, tVal) +
      finalPayment * accumulationFactor(rate, tRef + periods, tVal);
    return normalizeZero(pvStream + endTerms);
  }

  const n = discretePaymentCount(periods, interval);
  let total =
    initialPayment * accumulationFactor(rate, tRef, tVal) +
    finalPayment * accumulationFactor(rate, tRef + periods, tVal);
  for (let k = 1; k <= n; k++) {
    const tk = isDue ? (k - 1) * interval : k * interval;
    const amt = typeof payment === 'function' ? payment(tk) : payment;
    total += amt * accumulationFactor(rate, tRef + tk, tVal);
  }
  return normalizeZero(total);
}

/**
 * Evaluates the Wolfram-style time value of a lump sum, `Annuity`, `AnnuityDue`, or `Cashflow`
 * at valuation time `time` under interest specification `rate`.
 *
 * Supports:
 * - `TimeValue(amount, rate, time)` — accumulates/discounts `amount` from `0` to `time`.
 * - `TimeValue(Annuity(...), rate, time)` / `TimeValue(AnnuityDue(...), rate, time)` —
 *   closed-form evaluation for fixed payments, perpetuities (`Infinity`), and continuous streams (`q = 0`),
 *   plus Gauss-Legendre quadrature for continuous functional payment streams.
 * - `TimeValue(Cashflow(...), rate, time)` — discounts/accumulates each timed cash flow (numeric or date).
 * - Reference time offset via `[valuationTime, referenceTime]` (Wolfram `TimeValue[s, i, {t, t1}]`).
 * - Interest rate as scalar effective rate, unit-period rate schedule array `[r0, r1, ...]`,
 *   or force-of-interest function `(t) => delta(t)`.
 *
 * @param instrument - Lump-sum amount, `AnnuitySpec`, `AnnuityDueSpec`, or `CashflowSpec`
 * @param rate - Effective interest rate, rate schedule array, or force-of-interest function
 * @param time - Valuation time or `[valuationTime, referenceTime]` (default `0`)
 * @returns Equivalent single value at the valuation time
 * @throws `TypeError` when `instrument`, `rate`, or `time` has an invalid type
 * @throws `RangeError` when dates, schedules, or infinite functional annuities are invalid
 *
 * @example
 * ```ts
 * TimeValue(100, 0.06, 5)                          // => ~133.8226
 * TimeValue(Annuity(1000, 10), 0.06, 0)            // => ~7360.087
 * TimeValue(AnnuityDue(1000, 10), 0.06, 0)         // => ~7801.692
 * TimeValue(Cashflow([-1000, 600, 600]), 0.08, 0)  // => ~69.9588
 * ```
 */
export function TimeValue(
  instrument: TimeValueInstrument,
  rate: TimeValueRate,
  time: TimeValueTimeInput = 0
): number {
  if (
    typeof rate !== 'number' &&
    typeof rate !== 'function' &&
    !Array.isArray(rate) &&
    !(rate instanceof Float64Array)
  ) {
    throw new TypeError(
      'TimeValue: expected rate to be a number, numeric array, or force-of-interest function'
    );
  }

  // Date-based Cashflow valuation
  if (isCashflowObject(instrument)) {
    const hasDates = instrument.flows.some((entry) => entry.time instanceof Date);
    if (hasDates) {
      if (typeof rate !== 'number') {
        throw new TypeError(
          'TimeValue: date-based Cashflow requires a scalar annual effective rate'
        );
      }
      if (Number.isNaN(rate) || rate <= -1) return NaN;
      const valParts = parseUtcDate(time, 'time', 'TimeValue');
      let sum = 0;
      for (let i = 0; i < instrument.flows.length; i++) {
        const entry = instrument.flows[i];
        if (Number.isNaN(entry.amount)) return NaN;
        if (!(entry.time instanceof Date)) {
          throw new TypeError('TimeValue: cannot mix numeric and Date times inside one Cashflow');
        }
        const entryParts = parseUtcDate(entry.time, `flows[${i}].time`, 'TimeValue');
        const dtYears = yearFractionBetween(entryParts, valParts, 'ACT/ACT');
        sum += entry.amount * compoundFactor(rate, dtYears);
      }
      return normalizeZero(sum);
    }

    const { tVal, tRef } = parseNumericTimeArg(time);
    if (anyFinanceNaN(tVal, tRef)) return NaN;
    let sum = 0;
    for (let i = 0; i < instrument.flows.length; i++) {
      const entry = instrument.flows[i];
      if (typeof entry.time !== 'number') {
        throw new TypeError('TimeValue: expected numeric cashflow times');
      }
      if (anyFinanceNaN(entry.time, entry.amount)) return NaN;
      sum += entry.amount * accumulationFactor(rate, tRef + entry.time, tVal);
    }
    return normalizeZero(sum);
  }

  const { tVal, tRef } = parseNumericTimeArg(time);
  if (typeof instrument === 'number') {
    if (anyFinanceNaN(instrument, tVal, tRef)) return NaN;
    return normalizeZero(instrument * accumulationFactor(rate, tRef, tVal));
  }

  if (isAnnuityObject(instrument)) {
    return evaluateAnnuity(instrument, rate, tVal, tRef);
  }

  throw new TypeError(
    'TimeValue: expected instrument to be a number, Annuity, AnnuityDue, or Cashflow'
  );
}

/** Parses numeric `time` or `[tVal, tRef]` tuple for `TimeValue`. */
function parseNumericTimeArg(time: unknown): { readonly tVal: number; readonly tRef: number } {
  if (typeof time === 'number') {
    return { tVal: time, tRef: 0 };
  }
  if (Array.isArray(time) && time.length === 2) {
    const [tVal, tRef] = time;
    if (typeof tVal === 'number' && typeof tRef === 'number') {
      return { tVal, tRef };
    }
    if (isDateLike(tVal) && isDateLike(tRef)) {
      const dVal = parseUtcDate(tVal, 'time[0]', 'TimeValue');
      const dRef = parseUtcDate(tRef, 'time[1]', 'TimeValue');
      return { tVal: yearFractionBetween(dRef, dVal, 'ACT/ACT'), tRef: 0 };
    }
    throw new TypeError(
      'TimeValue: [valuationTime, referenceTime] elements must be numbers or dates'
    );
  }
  throw new TypeError('TimeValue: expected time to be a number or [valuationTime, referenceTime]');
}
