/**
 * Fixed-income bond valuation (`FinancialBond`) and option pricing / Greeks
 * (`FinancialDerivative`) matching Wolfram Language conventions.
 *
 * @packageDocumentation
 */

import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { yearFractionBetween } from './calendar.js';
import type { DayCountConvention } from './calendar.js';
import {
  assertFinanceNumber,
  assertOptionalNumber,
  brentRoot,
  anyFinanceNaN,
  isDateLike,
  normalizeZero,
  parseUtcDate,
  solveFinancialRoot,
  stdNormalCdf,
  stdNormalPdf,
} from './validation.js';
import type { FinanceDateInput } from './validation.js';

/** Bond contract specification for `FinancialBond`. */
export interface BondSpec {
  /** Par / redemption face value (e.g., `1000` or `100`). */
  readonly faceValue: number;
  /** Annual coupon rate as a decimal (e.g., `0.05` for 5%; `0` for zero-coupon). */
  readonly coupon: number;
  /** Maturity time in years (`Infinity` for a perpetual consol bond) or maturity calendar date. */
  readonly maturity: number | FinanceDateInput;
  /** Coupon payment spacing in years (default `1`; `0.5` semiannual, `0.25` quarterly). */
  readonly couponInterval?: number;
  /** Day-count convention used when `maturity` and `settlement` are dates (default `'ACT/ACT'`). */
  readonly dayCountConvention?: DayCountConvention;
}

/** Market / settlement parameters for `FinancialBond`. */
export interface BondAmbient {
  /**
   * Annual nominal yield-to-maturity compounded at coupon frequency (`1 / couponInterval`).
   * Required unless solving `'YieldToMaturity'` from `price` or `dirtyPrice`.
   */
  readonly interestRate?: number;
  /** Settlement time in years (default `0`) or settlement calendar date. */
  readonly settlement?: number | FinanceDateInput;
  /** Observed clean (flat) market price, used to solve `'YieldToMaturity'`. */
  readonly price?: number;
  /** Observed dirty (full) market price, used to solve `'YieldToMaturity'`. */
  readonly dirtyPrice?: number;
}

/** Property selector supported by `FinancialBond`. */
export type BondProperty =
  | 'Price'
  | 'CleanPrice'
  | 'DirtyPrice'
  | 'AccruedInterest'
  | 'Duration'
  | 'MacaulayDuration'
  | 'ModifiedDuration'
  | 'Convexity'
  | 'YieldToMaturity'
  | 'All';

/** Full metrics bundle returned by `FinancialBond(..., 'All')`. */
export interface BondMetrics {
  /** Clean (flat) price: `dirtyPrice - accruedInterest`. */
  readonly price: number;
  /** Clean (flat) price (alias of `price`). */
  readonly cleanPrice: number;
  /** Full (dirty) present value of remaining coupons and principal. */
  readonly dirtyPrice: number;
  /** Accrued coupon interest since the last coupon date. */
  readonly accruedInterest: number;
  /** Macaulay duration in years. */
  readonly macaulayDuration: number;
  /** Modified duration in years: `macaulayDuration / (1 + y * couponInterval)`. */
  readonly modifiedDuration: number;
  /** Bond convexity: `(1 / dirtyPrice) * d^2(dirtyPrice) / dy^2`. */
  readonly convexity: number;
  /** Annual nominal yield-to-maturity compounded at coupon frequency. */
  readonly yieldToMaturity: number;
}

/** Option exercise style. */
export type OptionExerciseStyle = 'European' | 'American';

/** Option payoff direction. */
export type OptionDirection = 'Call' | 'Put';

/** Option contract flavor. */
export type OptionFlavor = 'Vanilla' | 'CashOrNothing';

/** Structured derivative contract specification. */
export interface DerivativeInstrumentObject {
  /** Option direction: `'Call'` or `'Put'`. */
  readonly type: OptionDirection;
  /** Exercise style: `'European'` (default) or `'American'`. */
  readonly exercise?: OptionExerciseStyle;
  /** Option payoff flavor: `'Vanilla'` (default) or `'CashOrNothing'` (digital/binary). */
  readonly style?: OptionFlavor;
}

/**
 * Derivative instrument specification accepted by `FinancialDerivative`:
 * an object descriptor or Wolfram-style tuple (`['European', 'Call']` or `['Vanilla', 'European', 'Call']`).
 */
export type DerivativeInstrument =
  | DerivativeInstrumentObject
  | readonly [OptionExerciseStyle, OptionDirection]
  | readonly [OptionFlavor, OptionExerciseStyle, OptionDirection];

/** Contract terms for `FinancialDerivative`. */
export interface DerivativeParams {
  /** Strike / exercise price `K > 0`. */
  readonly strikePrice: number;
  /** Time to expiration in years (`>= 0`) or expiration calendar date (requires `market.valuationDate`). */
  readonly expiration: number | FinanceDateInput;
  /** Number of CRR binomial steps for American options (default `200`, max `5000`). */
  readonly steps?: number;
}

/** Market / ambient parameters for `FinancialDerivative`. */
export interface DerivativeMarket {
  /** Spot price of the underlying asset `S > 0`. */
  readonly currentPrice: number;
  /** Continuously compounded annual risk-free interest rate `r`. */
  readonly interestRate: number;
  /** Annualized volatility `sigma >= 0` (optional when solving `'ImpliedVolatility'`). */
  readonly volatility?: number;
  /** Continuously compounded dividend yield `q` (default `0`). */
  readonly dividend?: number;
  /** Reference valuation date when `params.expiration` is a calendar date. */
  readonly valuationDate?: FinanceDateInput;
  /** Observed option price, used when requesting `'ImpliedVolatility'`. */
  readonly optionPrice?: number;
}

/** Single property selector supported by `FinancialDerivative`. */
export type DerivativeProperty =
  'Value' | 'Price' | 'Delta' | 'Gamma' | 'Theta' | 'Vega' | 'Rho' | 'ImpliedVolatility';

/** Valuation and Greeks bundle returned by `FinancialDerivative(..., 'All' | 'Greeks')`. */
export interface DerivativeGreeks {
  /** Option fair value. */
  readonly value: number;
  /** First sensitivity to spot price (`dV / dS`). */
  readonly delta: number;
  /** Second sensitivity to spot price (`d^2V / dS^2`). */
  readonly gamma: number;
  /** Time decay sensitivity (`-dV / dT`, per year). */
  readonly theta: number;
  /** Volatility sensitivity (`dV / dsigma`, per 1.0 volatility unit). */
  readonly vega: number;
  /** Interest-rate sensitivity (`dV / dr`, per 1.0 rate unit). */
  readonly rho: number;
}

/** Resolves remaining time to maturity `T` in years for `FinancialBond`. */
function resolveBondRemainingTime(params: BondSpec, ambient: BondAmbient): number {
  const mat = params.maturity;
  const set = ambient.settlement ?? 0;

  if (typeof mat === 'number') {
    if (typeof set !== 'number') {
      throw new TypeError('FinancialBond: numeric maturity requires numeric settlement');
    }
    return mat - set;
  }

  if (isDateLike(mat)) {
    if (!isDateLike(set)) {
      throw new TypeError('FinancialBond: date maturity requires a date settlement');
    }
    const dMat = parseUtcDate(mat, 'maturity', 'FinancialBond');
    const dSet = parseUtcDate(set, 'settlement', 'FinancialBond');
    const basis: DayCountConvention = params.dayCountConvention ?? 'ACT/ACT';
    return yearFractionBetween(dSet, dMat, basis);
  }

  throw new TypeError('FinancialBond: maturity must be a number or date');
}

/** Computes bond cash-flow schedule metrics for finite remaining time `T > 0` at nominal yield `y`. */
function evaluateFiniteBondAtYield(
  face: number,
  couponRate: number,
  T: number,
  q: number,
  y: number
): {
  readonly dirtyPrice: number;
  readonly accruedInterest: number;
  readonly cleanPrice: number;
  readonly macaulayDuration: number;
  readonly modifiedDuration: number;
  readonly convexity: number;
} {
  const yp = y * q;
  if (yp <= -1) {
    return {
      dirtyPrice: NaN,
      accruedInterest: NaN,
      cleanPrice: NaN,
      macaulayDuration: NaN,
      modifiedDuration: NaN,
      convexity: NaN,
    };
  }

  const couponPmt = face * couponRate * q;
  const rawPeriods = T / q;
  const rounded = Math.round(rawPeriods);
  const nCoupons =
    Math.abs(rawPeriods - rounded) <= 1e-11 * Math.max(1, rounded)
      ? rounded
      : Math.ceil(rawPeriods);

  // First remaining coupon time t_1 in (0, q]; elapsed fraction alpha = 1 - t_1 / q
  const t1 = T - (nCoupons - 1) * q;
  const elapsedFrac = Math.max(0, 1 - t1 / q);
  const accruedInterest = couponRate === 0 ? 0 : elapsedFrac * couponPmt;

  const logBase = Math.log1p(yp);
  const inv1pYp = 1 / (1 + yp);

  let dirtyPrice = 0;
  let weightedTime = 0;
  let convexitySum = 0;

  for (let k = 0; k < nCoupons; k++) {
    const tk = t1 + k * q;
    const cf = k === nCoupons - 1 ? couponPmt + face : couponPmt;
    const periodsFromSet = tk / q;
    const disc = Math.exp(-periodsFromSet * logBase);
    const pvCf = cf * disc;
    dirtyPrice += pvCf;
    weightedTime += tk * pvCf;
    convexitySum += tk * (tk + q) * pvCf;
  }

  const cleanPrice = dirtyPrice - accruedInterest;
  const macaulayDuration = dirtyPrice === 0 ? NaN : weightedTime / dirtyPrice;
  const modifiedDuration = macaulayDuration * inv1pYp;
  const convexity = dirtyPrice === 0 ? NaN : (convexitySum * inv1pYp * inv1pYp) / dirtyPrice;

  return {
    dirtyPrice: normalizeZero(dirtyPrice),
    accruedInterest: normalizeZero(accruedInterest),
    cleanPrice: normalizeZero(cleanPrice),
    macaulayDuration: normalizeZero(macaulayDuration),
    modifiedDuration: normalizeZero(modifiedDuration),
    convexity: normalizeZero(convexity),
  };
}

/**
 * Values a fixed-coupon, zero-coupon, or perpetual (consol) bond and computes its
 * clean/dirty price, accrued interest, Macaulay & modified duration, convexity, or yield to maturity.
 *
 * Matches Wolfram Language `FinancialBond[params, ambient, property]`:
 * - Default (no `property` or `'Price'` / `'CleanPrice'`) returns the clean (flat) price.
 * - Nominal yield `interestRate` is compounded at the coupon frequency (`1 / couponInterval`).
 * - Supports numeric years (`maturity: 10, settlement: 0.75`), calendar dates, and perpetual
 *   consol bonds (`maturity: Infinity`).
 *
 * @param params - Bond contract terms (`faceValue`, `coupon`, `maturity`, `couponInterval?`)
 * @param ambient - Market / settlement parameters (`interestRate?`, `settlement?`, `price?`)
 * @param property - Metric to compute (default `'Price'`, or `'All'` for full `BondMetrics`)
 * @returns Numeric metric value, or `BondMetrics` when `property === 'All'`
 * @throws `TypeError` when input objects or fields have invalid types
 * @throws `RangeError` when contract parameters are out of domain
 * @throws `NumericError` when solving `'YieldToMaturity'` fails to converge
 *
 * @example
 * ```ts
 * FinancialBond(
 *   { faceValue: 1000, coupon: 0.0575, maturity: 30 },
 *   { interestRate: 0.06, settlement: 0 }
 * ) // => ~965.588
 * ```
 */
export function FinancialBond(params: BondSpec, ambient: BondAmbient, property: 'All'): BondMetrics;
export function FinancialBond(
  params: BondSpec,
  ambient: BondAmbient,
  property?: Exclude<BondProperty, 'All'>
): number;
export function FinancialBond(
  params: BondSpec,
  ambient: BondAmbient,
  property: BondProperty = 'Price'
): number | BondMetrics {
  if (typeof params !== 'object' || params === null) {
    throw new TypeError('FinancialBond: params must be an object');
  }
  if (typeof ambient !== 'object' || ambient === null) {
    throw new TypeError('FinancialBond: ambient must be an object');
  }

  const face = assertFinanceNumber(params.faceValue, 'params.faceValue', 'FinancialBond');
  const coupon = assertFinanceNumber(params.coupon, 'params.coupon', 'FinancialBond');
  const q = assertOptionalNumber(
    params.couponInterval,
    1,
    'params.couponInterval',
    'FinancialBond'
  );
  const T = resolveBondRemainingTime(params, ambient);

  if (anyFinanceNaN(face, coupon, q, T)) {
    return property === 'All'
      ? {
          price: NaN,
          cleanPrice: NaN,
          dirtyPrice: NaN,
          accruedInterest: NaN,
          macaulayDuration: NaN,
          modifiedDuration: NaN,
          convexity: NaN,
          yieldToMaturity: NaN,
        }
      : NaN;
  }

  if (face < 0) {
    throw new RangeError('FinancialBond: faceValue must be >= 0');
  }
  if (!Number.isFinite(q) || q <= 0) {
    throw new RangeError('FinancialBond: couponInterval must be a finite positive number');
  }
  if (T < 0) {
    throw new RangeError('FinancialBond: settlement cannot be after maturity');
  }

  // Consol / perpetual bond (maturity === Infinity)
  if (T === Infinity) {
    let y: number;
    if (ambient.interestRate !== undefined) {
      y = assertFinanceNumber(ambient.interestRate, 'ambient.interestRate', 'FinancialBond');
    } else if (ambient.price !== undefined || ambient.dirtyPrice !== undefined) {
      const targetPrice = assertFinanceNumber(
        ambient.price ?? ambient.dirtyPrice,
        'ambient.price',
        'FinancialBond'
      );
      if (targetPrice <= 0 || face * coupon <= 0) {
        throw new RangeError(
          'FinancialBond: perpetual bond YTM requires positive price and coupon'
        );
      }
      y = (face * coupon) / targetPrice;
    } else {
      throw new TypeError('FinancialBond: ambient must specify interestRate or price');
    }
    if (Number.isNaN(y)) return NaN;
    if (y <= 0) {
      throw new RangeError('FinancialBond: perpetual bond requires interestRate > 0');
    }
    const p = (face * coupon) / y;
    const modDur = 1 / y;
    const macDur = modDur * (1 + y * q);
    const conv = 2 / (y * y);
    return selectBondProperty(
      {
        price: p,
        cleanPrice: p,
        dirtyPrice: p,
        accruedInterest: 0,
        macaulayDuration: macDur,
        modifiedDuration: modDur,
        convexity: conv,
        yieldToMaturity: y,
      },
      property
    );
  }

  // Solve for YieldToMaturity if requested (or if interestRate omitted and price supplied)
  let y: number;
  if (
    property === 'YieldToMaturity' ||
    (ambient.interestRate === undefined &&
      (ambient.price !== undefined || ambient.dirtyPrice !== undefined))
  ) {
    if (ambient.price === undefined && ambient.dirtyPrice === undefined) {
      if (ambient.interestRate !== undefined) {
        y = assertFinanceNumber(ambient.interestRate, 'ambient.interestRate', 'FinancialBond');
      } else {
        throw new TypeError(
          'FinancialBond: YieldToMaturity requires ambient.price, ambient.dirtyPrice, or ambient.interestRate'
        );
      }
    } else {
      const useDirty = ambient.dirtyPrice !== undefined;
      const target = assertFinanceNumber(
        useDirty ? ambient.dirtyPrice : ambient.price,
        useDirty ? 'ambient.dirtyPrice' : 'ambient.price',
        'FinancialBond'
      );
      if (Number.isNaN(target)) return NaN;
      if (!Number.isFinite(target) || target <= 0) {
        throw new RangeError('FinancialBond: market price must be a finite positive number');
      }
      if (T === 0) {
        throw new RangeError('FinancialBond: cannot solve YieldToMaturity at maturity (T = 0)');
      }
      const lowerBound = -1 / q;
      const guess =
        ambient.interestRate !== undefined
          ? assertFinanceNumber(ambient.interestRate, 'ambient.interestRate', 'FinancialBond')
          : Math.max(0.01, coupon);
      y = solveFinancialRoot(
        (yieldCandidate) => {
          const m = evaluateFiniteBondAtYield(face, coupon, T, q, yieldCandidate);
          return (useDirty ? m.dirtyPrice : m.cleanPrice) - target;
        },
        (yieldCandidate) => {
          const m = evaluateFiniteBondAtYield(face, coupon, T, q, yieldCandidate);
          return -m.dirtyPrice * m.modifiedDuration;
        },
        guess,
        lowerBound,
        Math.max(face, target),
        'FinancialBond'
      );
    }
  } else {
    y = assertFinanceNumber(ambient.interestRate, 'ambient.interestRate', 'FinancialBond');
  }

  if (Number.isNaN(y)) {
    return property === 'All'
      ? {
          price: NaN,
          cleanPrice: NaN,
          dirtyPrice: NaN,
          accruedInterest: NaN,
          macaulayDuration: NaN,
          modifiedDuration: NaN,
          convexity: NaN,
          yieldToMaturity: NaN,
        }
      : NaN;
  }

  if (T === 0) {
    return selectBondProperty(
      {
        price: face,
        cleanPrice: face,
        dirtyPrice: face,
        accruedInterest: 0,
        macaulayDuration: 0,
        modifiedDuration: 0,
        convexity: 0,
        yieldToMaturity: y,
      },
      property
    );
  }

  const evaluated = evaluateFiniteBondAtYield(face, coupon, T, q, y);
  return selectBondProperty(
    {
      price: evaluated.cleanPrice,
      cleanPrice: evaluated.cleanPrice,
      dirtyPrice: evaluated.dirtyPrice,
      accruedInterest: evaluated.accruedInterest,
      macaulayDuration: evaluated.macaulayDuration,
      modifiedDuration: evaluated.modifiedDuration,
      convexity: evaluated.convexity,
      yieldToMaturity: y,
    },
    property
  );
}

function selectBondProperty(metrics: BondMetrics, property: BondProperty): number | BondMetrics {
  switch (property) {
    case 'All':
      return metrics;
    case 'Price':
    case 'CleanPrice':
      return metrics.cleanPrice;
    case 'DirtyPrice':
      return metrics.dirtyPrice;
    case 'AccruedInterest':
      return metrics.accruedInterest;
    case 'Duration':
    case 'MacaulayDuration':
      return metrics.macaulayDuration;
    case 'ModifiedDuration':
      return metrics.modifiedDuration;
    case 'Convexity':
      return metrics.convexity;
    case 'YieldToMaturity':
      return metrics.yieldToMaturity;
    default:
      throw new RangeError(`FinancialBond: unknown property "${String(property)}"`);
  }
}

/** Parses and validates the instrument argument of `FinancialDerivative`. */
function parseDerivativeInstrument(instrument: unknown): {
  readonly style: OptionFlavor;
  readonly exercise: OptionExerciseStyle;
  readonly type: OptionDirection;
} {
  let style: unknown = 'Vanilla';
  let exercise: unknown = 'European';
  let type: unknown;

  if (Array.isArray(instrument)) {
    if (instrument.length === 2) {
      [exercise, type] = instrument;
    } else if (instrument.length === 3) {
      [style, exercise, type] = instrument;
    } else {
      throw new RangeError(
        'FinancialDerivative: instrument tuple must be [exercise, type] or [style, exercise, type]'
      );
    }
  } else if (typeof instrument === 'object' && instrument !== null) {
    style = Reflect.get(instrument, 'style') ?? 'Vanilla';
    exercise = Reflect.get(instrument, 'exercise') ?? 'European';
    type = Reflect.get(instrument, 'type');
  } else {
    throw new TypeError(
      'FinancialDerivative: instrument must be an object or tuple ([exercise, type])'
    );
  }

  if (style !== 'Vanilla' && style !== 'CashOrNothing') {
    throw new RangeError(`FinancialDerivative: unsupported option style "${String(style)}"`);
  }
  if (exercise !== 'European' && exercise !== 'American') {
    throw new RangeError(`FinancialDerivative: unsupported exercise style "${String(exercise)}"`);
  }
  if (type !== 'Call' && type !== 'Put') {
    throw new RangeError(`FinancialDerivative: option type must be "Call" or "Put"`);
  }
  return { style, exercise, type };
}

/** Exact Black-Scholes-Merton pricing and analytical Greeks for European vanilla options. */
function blackScholesEuropean(
  type: OptionDirection,
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  q: number
): DerivativeGreeks {
  const isCall = type === 'Call';

  if (T === 0) {
    const intrinsic = isCall ? Math.max(S - K, 0) : Math.max(K - S, 0);
    const delta = isCall ? (S > K ? 1 : S < K ? 0 : 0.5) : S < K ? -1 : S > K ? 0 : -0.5;
    return { value: intrinsic, delta, gamma: 0, theta: 0, vega: 0, rho: 0 };
  }

  const dfR = Math.exp(-r * T);
  const dfQ = Math.exp(-q * T);

  if (sigma === 0) {
    const fwdDiff = S * dfQ - K * dfR;
    const inMoney = isCall ? fwdDiff > 0 : fwdDiff < 0;
    const value = inMoney ? Math.abs(fwdDiff) : 0;
    const delta = inMoney ? (isCall ? dfQ : -dfQ) : 0;
    const rho = inMoney ? (isCall ? K * T * dfR : -K * T * dfR) : 0;
    const theta = inMoney ? (isCall ? -r * K * dfR + q * S * dfQ : r * K * dfR - q * S * dfQ) : 0;
    return {
      value: normalizeZero(value),
      delta: normalizeZero(delta),
      gamma: 0,
      theta: normalizeZero(theta),
      vega: 0,
      rho: normalizeZero(rho),
    };
  }

  const sqrtT = Math.sqrt(T);
  const sigSqrtT = sigma * sqrtT;
  const d1 = (Math.log(S / K) + (r - q + 0.5 * sigma * sigma) * T) / sigSqrtT;
  const d2 = d1 - sigSqrtT;

  const pdfD1 = stdNormalPdf(d1);
  const gamma = (dfQ * pdfD1) / (S * sigSqrtT);
  const vega = S * dfQ * pdfD1 * sqrtT;
  const commonTheta = (-S * dfQ * pdfD1 * sigma) / (2 * sqrtT);

  if (isCall) {
    const nd1 = stdNormalCdf(d1);
    const nd2 = stdNormalCdf(d2);
    return {
      value: normalizeZero(S * dfQ * nd1 - K * dfR * nd2),
      delta: normalizeZero(dfQ * nd1),
      gamma: normalizeZero(gamma),
      theta: normalizeZero(commonTheta - r * K * dfR * nd2 + q * S * dfQ * nd1),
      vega: normalizeZero(vega),
      rho: normalizeZero(K * T * dfR * nd2),
    };
  }

  const nNegD1 = stdNormalCdf(-d1);
  const nNegD2 = stdNormalCdf(-d2);
  return {
    value: normalizeZero(K * dfR * nNegD2 - S * dfQ * nNegD1),
    delta: normalizeZero(-dfQ * nNegD1),
    gamma: normalizeZero(gamma),
    theta: normalizeZero(commonTheta + r * K * dfR * nNegD2 - q * S * dfQ * nNegD1),
    vega: normalizeZero(vega),
    rho: normalizeZero(-K * T * dfR * nNegD2),
  };
}

/** Exact Black-Scholes pricing and analytical Greeks for European cash-or-nothing digital options. */
function digitalEuropean(
  type: OptionDirection,
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  q: number
): DerivativeGreeks {
  const isCall = type === 'Call';
  if (T === 0) {
    const value = isCall ? (S > K ? 1 : 0) : S < K ? 1 : 0;
    return { value, delta: 0, gamma: 0, theta: 0, vega: 0, rho: 0 };
  }
  const dfR = Math.exp(-r * T);
  if (sigma === 0) {
    const fwd = S * Math.exp((r - q) * T);
    const inMoney = isCall ? fwd > K : fwd < K;
    return {
      value: inMoney ? dfR : 0,
      delta: 0,
      gamma: 0,
      theta: inMoney ? r * dfR : 0,
      vega: 0,
      rho: inMoney ? -T * dfR : 0,
    };
  }
  const sqrtT = Math.sqrt(T);
  const sigSqrtT = sigma * sqrtT;
  const d1 = (Math.log(S / K) + (r - q + 0.5 * sigma * sigma) * T) / sigSqrtT;
  const d2 = d1 - sigSqrtT;
  const pdfD2 = stdNormalPdf(d2);
  const sign = isCall ? 1 : -1;
  const prob = isCall ? stdNormalCdf(d2) : stdNormalCdf(-d2);
  const value = dfR * prob;
  const delta = (sign * dfR * pdfD2) / (S * sigSqrtT);
  const gamma = (-sign * dfR * pdfD2 * d1) / (S * S * sigma * sigma * T);
  const vega = (-sign * dfR * pdfD2 * d1) / sigma;
  const rho = -T * value + (sign * dfR * pdfD2 * sqrtT) / sigma;
  const theta = r * value + sign * dfR * pdfD2 * (d1 / (2 * T) - (r - q) / sigSqrtT);
  return {
    value: normalizeZero(value),
    delta: normalizeZero(delta),
    gamma: normalizeZero(gamma),
    theta: normalizeZero(theta),
    vega: normalizeZero(vega),
    rho: normalizeZero(rho),
  };
}

/** Cox-Ross-Rubinstein binomial tree pricer for American vanilla options (returns tree nodes 0..2). */
function crrAmericanCore(
  type: OptionDirection,
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  q: number,
  requestedSteps: number
): {
  readonly v00: number;
  readonly v10: number;
  readonly v11: number;
  readonly v20: number;
  readonly v21: number;
  readonly v22: number;
  readonly u: number;
  readonly d: number;
  readonly dt: number;
} {
  const isCall = type === 'Call';
  // Ensure risk-neutral probability p lies strictly in (0, 1)
  let steps = Math.max(2, Math.round(requestedSteps));
  const driftRate = Math.abs(r - q);
  if (driftRate > 0 && sigma > 0) {
    const minSteps = Math.ceil((driftRate * driftRate * T) / (sigma * sigma)) + 2;
    if (steps < minSteps) {
      steps = Math.min(5000, minSteps);
    }
  }

  const dt = T / steps;
  const u = Math.exp(sigma * Math.sqrt(dt));
  const d = 1 / u;
  const disc = Math.exp(-r * dt);
  const p = (Math.exp((r - q) * dt) - d) / (u - d);
  const pClamped = Math.min(1, Math.max(0, p));
  const oneMinusP = 1 - pClamped;

  const vals = new Float64Array(steps + 1);
  for (let j = 0; j <= steps; j++) {
    const spot = S * Math.pow(u, j) * Math.pow(d, steps - j);
    vals[j] = isCall ? Math.max(spot - K, 0) : Math.max(K - spot, 0);
  }

  let v20 = 0;
  let v21 = 0;
  let v22 = 0;
  let v10 = 0;
  let v11 = 0;

  for (let i = steps - 1; i >= 0; i--) {
    for (let j = 0; j <= i; j++) {
      const cont = disc * (pClamped * vals[j + 1] + oneMinusP * vals[j]);
      const spot = S * Math.pow(u, j) * Math.pow(d, i - j);
      const exer = isCall ? Math.max(spot - K, 0) : Math.max(K - spot, 0);
      vals[j] = cont > exer ? cont : exer;
    }
    if (i === 2) {
      v20 = vals[0];
      v21 = vals[1];
      v22 = vals[2];
    } else if (i === 1) {
      v10 = vals[0];
      v11 = vals[1];
    }
  }

  return { v00: vals[0], v10, v11, v20, v21, v22, u, d, dt };
}

/** Computes American vanilla option price and Greeks via CRR binomial tree. */
function binomialAmerican(
  type: OptionDirection,
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  q: number,
  steps: number
): DerivativeGreeks {
  if (T === 0 || sigma === 0) {
    // At T = 0 or zero volatility, compare immediate vs discounted forward exercise
    const eu = blackScholesEuropean(type, S, K, T, r, sigma, q);
    const immediate = type === 'Call' ? Math.max(S - K, 0) : Math.max(K - S, 0);
    if (immediate >= eu.value) {
      const delta = type === 'Call' ? (S > K ? 1 : 0) : S < K ? -1 : 0;
      return { value: immediate, delta, gamma: 0, theta: 0, vega: 0, rho: 0 };
    }
    return eu;
  }

  const base = crrAmericanCore(type, S, K, T, r, sigma, q, steps);
  const su = S * base.u;
  const sd = S * base.d;
  const suu = su * base.u;
  const sdd = sd * base.d;

  const delta = (base.v11 - base.v10) / (su - sd);
  const deltaUp = (base.v22 - base.v21) / (suu - S);
  const deltaDown = (base.v21 - base.v20) / (S - sdd);
  const gamma = (deltaUp - deltaDown) / (0.5 * (suu - sdd));
  const theta = (base.v21 - base.v00) / (2 * base.dt);

  const dSig = Math.max(1e-4, 1e-3 * sigma);
  const vSigUp = crrAmericanCore(type, S, K, T, r, sigma + dSig, q, steps).v00;
  const vSigDn = crrAmericanCore(type, S, K, T, r, Math.max(1e-6, sigma - dSig), q, steps).v00;
  const vega = (vSigUp - vSigDn) / (sigma + dSig - Math.max(1e-6, sigma - dSig));

  const dR = 1e-4;
  const vRUp = crrAmericanCore(type, S, K, T, r + dR, sigma, q, steps).v00;
  const vRDn = crrAmericanCore(type, S, K, T, r - dR, sigma, q, steps).v00;
  const rho = (vRUp - vRDn) / (2 * dR);

  return {
    value: normalizeZero(base.v00),
    delta: normalizeZero(delta),
    gamma: normalizeZero(gamma),
    theta: normalizeZero(theta),
    vega: normalizeZero(vega),
    rho: normalizeZero(rho),
  };
}

/** Solves implied Black-Scholes volatility from a European vanilla option price. */
function solveImpliedVolatility(
  type: OptionDirection,
  S: number,
  K: number,
  T: number,
  r: number,
  q: number,
  marketPrice: number
): number {
  if (T <= 0) {
    throw new RangeError('FinancialDerivative: ImpliedVolatility requires expiration > 0');
  }
  const dfR = Math.exp(-r * T);
  const dfQ = Math.exp(-q * T);
  const lowerPrice =
    type === 'Call' ? Math.max(S * dfQ - K * dfR, 0) : Math.max(K * dfR - S * dfQ, 0);
  const upperPrice = type === 'Call' ? S * dfQ : K * dfR;

  if (marketPrice < lowerPrice - 1e-12 || marketPrice > upperPrice + 1e-12) {
    throw new NumericError({
      reason: 'convergence',
      message:
        'FinancialDerivative: optionPrice violates no-arbitrage bounds for implied volatility',
    });
  }
  if (Math.abs(marketPrice - lowerPrice) <= 1e-13) return 0;

  // Safeguarded Newton-Raphson using exact Vega, then Brent fallback on [1e-8, 20]
  let sigma = 0.25;
  for (let i = 0; i < 60; i++) {
    const res = blackScholesEuropean(type, S, K, T, r, sigma, q);
    const diff = res.value - marketPrice;
    if (Math.abs(diff) <= 1e-12 * Math.max(1, marketPrice)) {
      return normalizeZero(sigma);
    }
    if (res.vega < 1e-12) break;
    const next = sigma - diff / res.vega;
    if (!Number.isFinite(next) || next <= 0 || next > 50) break;
    sigma = next;
  }

  return normalizeZero(
    brentRoot(
      (vol) => blackScholesEuropean(type, S, K, T, r, vol, q).value - marketPrice,
      1e-8,
      20,
      1e-12,
      200
    )
  );
}

/**
 * Prices European and American financial derivatives and computes analytical/tree Greeks.
 *
 * Matches Wolfram Language `FinancialDerivative[instrument, params, market, property]`:
 * - European vanilla options use exact Black-Scholes-Merton with continuous dividend yield `q`
 *   and full closed-form Greeks (`Delta`, `Gamma`, `Theta`, `Vega`, `Rho`, `ImpliedVolatility`).
 * - European `'CashOrNothing'` digital options use exact closed-form Black-Scholes formulas.
 * - American vanilla options use a Cox-Ross-Rubinstein (CRR) binomial tree with early exercise.
 * - Pass `'All'` or `'Greeks'` to obtain the full `DerivativeGreeks` bundle, or an array of
 *   property names (e.g., `['Value', 'Delta', 'Gamma']`) to obtain a tuple of numbers.
 *
 * @param instrument - Option spec object or tuple (`['European', 'Call']`, `['American', 'Put']`, etc.)
 * @param params - Contract terms (`strikePrice`, `expiration`, optional `steps`)
 * @param market - Market parameters (`currentPrice`, `interestRate`, `volatility`, optional `dividend`)
 * @param property - Metric name, list of metric names, or `'All'`/`'Greeks'` (default `'Value'`)
 * @returns Numeric value, array of numeric values, or `DerivativeGreeks` object
 * @throws `TypeError` when input objects or numeric fields have invalid types
 * @throws `RangeError` when prices, expiration, volatility, or step count are out of domain
 * @throws `NumericError` when `'ImpliedVolatility'` cannot converge within arbitrage bounds
 *
 * @example
 * ```ts
 * FinancialDerivative(
 *   ['European', 'Call'],
 *   { strikePrice: 100, expiration: 1 },
 *   { currentPrice: 100, interestRate: 0.05, volatility: 0.2 }
 * ) // => ~10.4505836
 * ```
 */
export function FinancialDerivative(
  instrument: DerivativeInstrument,
  params: DerivativeParams,
  market: DerivativeMarket,
  property: 'All' | 'Greeks'
): DerivativeGreeks;
export function FinancialDerivative(
  instrument: DerivativeInstrument,
  params: DerivativeParams,
  market: DerivativeMarket,
  property: readonly DerivativeProperty[]
): number[];
export function FinancialDerivative(
  instrument: DerivativeInstrument,
  params: DerivativeParams,
  market: DerivativeMarket,
  property?: DerivativeProperty
): number;
export function FinancialDerivative(
  instrument: DerivativeInstrument,
  params: DerivativeParams,
  market: DerivativeMarket,
  property: DerivativeProperty | 'All' | 'Greeks' | readonly DerivativeProperty[] = 'Value'
): number | number[] | DerivativeGreeks {
  const { style, exercise, type } = parseDerivativeInstrument(instrument);

  if (typeof params !== 'object' || params === null) {
    throw new TypeError('FinancialDerivative: params must be an object');
  }
  if (typeof market !== 'object' || market === null) {
    throw new TypeError('FinancialDerivative: market must be an object');
  }

  const K = assertFinanceNumber(params.strikePrice, 'params.strikePrice', 'FinancialDerivative');
  const S = assertFinanceNumber(market.currentPrice, 'market.currentPrice', 'FinancialDerivative');
  const r = assertFinanceNumber(market.interestRate, 'market.interestRate', 'FinancialDerivative');
  const q = assertOptionalNumber(market.dividend, 0, 'market.dividend', 'FinancialDerivative');
  const steps = assertOptionalNumber(params.steps, 200, 'params.steps', 'FinancialDerivative');

  let T: number;
  if (typeof params.expiration === 'number') {
    T = params.expiration;
  } else if (isDateLike(params.expiration)) {
    if (!isDateLike(market.valuationDate)) {
      throw new TypeError('FinancialDerivative: date expiration requires market.valuationDate');
    }
    const dExp = parseUtcDate(params.expiration, 'params.expiration', 'FinancialDerivative');
    const dVal = parseUtcDate(market.valuationDate, 'market.valuationDate', 'FinancialDerivative');
    T = yearFractionBetween(dVal, dExp, 'ACT/365');
  } else {
    throw new TypeError('FinancialDerivative: params.expiration must be a number or date');
  }

  if (property === 'ImpliedVolatility') {
    const optPrice = assertFinanceNumber(
      market.optionPrice,
      'market.optionPrice',
      'FinancialDerivative'
    );
    if (anyFinanceNaN(S, K, T, r, q, optPrice)) return NaN;
    if (S <= 0 || K <= 0 || T < 0) {
      throw new RangeError(
        'FinancialDerivative: requires currentPrice > 0, strikePrice > 0, expiration >= 0'
      );
    }
    return solveImpliedVolatility(type, S, K, T, r, q, optPrice);
  }

  const sigma = assertFinanceNumber(market.volatility, 'market.volatility', 'FinancialDerivative');

  if (anyFinanceNaN(S, K, T, r, sigma, q, steps)) {
    if (property === 'All' || property === 'Greeks') {
      return { value: NaN, delta: NaN, gamma: NaN, theta: NaN, vega: NaN, rho: NaN };
    }
    if (Array.isArray(property)) {
      return property.map(() => NaN);
    }
    return NaN;
  }

  if (!Number.isFinite(S) || S <= 0) {
    throw new RangeError('FinancialDerivative: currentPrice must be finite and > 0');
  }
  if (!Number.isFinite(K) || K <= 0) {
    throw new RangeError('FinancialDerivative: strikePrice must be finite and > 0');
  }
  if (!Number.isFinite(T) || T < 0) {
    throw new RangeError('FinancialDerivative: expiration must be finite and >= 0');
  }
  if (!Number.isFinite(sigma) || sigma < 0) {
    throw new RangeError('FinancialDerivative: volatility must be finite and >= 0');
  }
  if (!Number.isFinite(r) || !Number.isFinite(q)) {
    throw new RangeError('FinancialDerivative: interestRate and dividend must be finite');
  }
  if (!Number.isInteger(steps) || steps < 2 || steps > 5000) {
    throw new RangeError('FinancialDerivative: steps must be an integer between 2 and 5000');
  }

  let greeks: DerivativeGreeks;
  if (style === 'CashOrNothing') {
    if (exercise === 'American') {
      throw new RangeError('FinancialDerivative: American CashOrNothing options are not supported');
    }
    greeks = digitalEuropean(type, S, K, T, r, sigma, q);
  } else if (exercise === 'European') {
    greeks = blackScholesEuropean(type, S, K, T, r, sigma, q);
  } else {
    greeks = binomialAmerican(type, S, K, T, r, sigma, q, steps);
  }

  if (property === 'All' || property === 'Greeks') {
    return greeks;
  }

  const pick = (prop: DerivativeProperty): number => {
    switch (prop) {
      case 'Value':
      case 'Price':
        return greeks.value;
      case 'Delta':
        return greeks.delta;
      case 'Gamma':
        return greeks.gamma;
      case 'Theta':
        return greeks.theta;
      case 'Vega':
        return greeks.vega;
      case 'Rho':
        return greeks.rho;
      case 'ImpliedVolatility': {
        const optPrice = assertFinanceNumber(
          market.optionPrice,
          'market.optionPrice',
          'FinancialDerivative'
        );
        return solveImpliedVolatility(type, S, K, T, r, q, optPrice);
      }
      default:
        throw new RangeError(`FinancialDerivative: unknown property "${String(prop)}"`);
    }
  };

  if (typeof property === 'string') {
    return pick(property);
  }
  return property.map((p) => pick(p));
}
