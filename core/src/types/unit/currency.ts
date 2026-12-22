/**
 * Money dimension, currency quantities, offline-deterministic currency conversion
 * (`CurrencyConvert`), and CPI/rate inflation adjustment (`InflationAdjust`).
 *
 * All rates and historical CPI-U data are bundled statically for 100% offline,
 * deterministic execution with zero network calls and zero runtime dependencies.
 * Callers can always pass explicit exchange rates or CPI tables.
 *
 * @module @danielsimonjr/mathts-core/types/unit/currency
 */

import { Unit } from './index.js';
import { DimensionMismatchError } from './errors.js';
import { IndependentUnitDimension } from './quantities.js';

/** Independent dimensional token for monetary quantities (`MoneyUnit`). */
export const CURRENCY_DIMENSION = /* #__PURE__ */ IndependentUnitDimension('MoneyUnit');

/** Metadata for a supported ISO-4217 currency. */
export interface CurrencyMeta {
  /** Three-letter ISO-4217 code (e.g. `'USD'`, `'EUR'`). */
  readonly code: string;
  /** Display symbol (e.g. `'$'`, `'€'`, `'£'`). */
  readonly symbol: string;
  /** Human-readable name. */
  readonly name: string;
  /** Standard minor-unit decimal places (e.g. `2` for USD, `0` for JPY). */
  readonly decimals: number;
}

function buildCurrencyMeta(): Readonly<Record<string, CurrencyMeta>> {
  return Object.freeze({
    USD: Object.freeze({ code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2 }),
    EUR: Object.freeze({ code: 'EUR', symbol: '€', name: 'Euro', decimals: 2 }),
    GBP: Object.freeze({ code: 'GBP', symbol: '£', name: 'British Pound', decimals: 2 }),
    JPY: Object.freeze({ code: 'JPY', symbol: '¥', name: 'Japanese Yen', decimals: 0 }),
    CHF: Object.freeze({ code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', decimals: 2 }),
    CAD: Object.freeze({ code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', decimals: 2 }),
    AUD: Object.freeze({ code: 'AUD', symbol: 'A$', name: 'Australian Dollar', decimals: 2 }),
    CNY: Object.freeze({ code: 'CNY', symbol: 'CN¥', name: 'Chinese Yuan', decimals: 2 }),
    INR: Object.freeze({ code: 'INR', symbol: '₹', name: 'Indian Rupee', decimals: 2 }),
    MXN: Object.freeze({ code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', decimals: 2 }),
    BRL: Object.freeze({ code: 'BRL', symbol: 'R$', name: 'Brazilian Real', decimals: 2 }),
    KRW: Object.freeze({ code: 'KRW', symbol: '₩', name: 'South Korean Won', decimals: 0 }),
    SEK: Object.freeze({ code: 'SEK', symbol: 'kr', name: 'Swedish Krona', decimals: 2 }),
    NOK: Object.freeze({ code: 'NOK', symbol: 'kr', name: 'Norwegian Krone', decimals: 2 }),
    DKK: Object.freeze({ code: 'DKK', symbol: 'kr', name: 'Danish Krone', decimals: 2 }),
    NZD: Object.freeze({ code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', decimals: 2 }),
    SGD: Object.freeze({ code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', decimals: 2 }),
    HKD: Object.freeze({ code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar', decimals: 2 }),
    PLN: Object.freeze({ code: 'PLN', symbol: 'zł', name: 'Polish Zloty', decimals: 2 }),
    CZK: Object.freeze({ code: 'CZK', symbol: 'Kč', name: 'Czech Koruna', decimals: 2 }),
  });
}

/** Static ISO-4217 metadata for major world currencies. */
export const CURRENCY_META: Readonly<Record<string, CurrencyMeta>> =
  /* #__PURE__ */ buildCurrencyMeta();

/**
 * Default offline reference exchange rates (units per 1 USD, static snapshot).
 * Callers requiring exact market rates should pass `rates` to {@link CurrencyConvert}
 * or call {@link setExchangeRates}.
 */
const DEFAULT_REFERENCE_RATES_PER_USD: Readonly<Record<string, number>> =
  /* #__PURE__ */ Object.freeze({
    USD: 1.0,
    EUR: 0.92,
    GBP: 0.79,
    JPY: 150.0,
    CHF: 0.88,
    CAD: 1.36,
    AUD: 1.52,
    CNY: 7.24,
    INR: 83.5,
    MXN: 17.1,
    BRL: 5.05,
    KRW: 1350.0,
    SEK: 10.6,
    NOK: 10.8,
    DKK: 6.86,
    NZD: 1.65,
    SGD: 1.34,
    HKD: 7.82,
    PLN: 3.98,
    CZK: 23.2,
  });

const SYMBOL_TO_CODE: Readonly<Record<string, string>> = /* #__PURE__ */ Object.freeze({
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '¥': 'JPY',
  '₹': 'INR',
  '₩': 'KRW',
});

let sessionRatesPerBase: Record<string, number> | null = null;

function getActiveSessionRates(): Record<string, number> {
  if (sessionRatesPerBase === null) {
    sessionRatesPerBase = { ...DEFAULT_REFERENCE_RATES_PER_USD };
  }
  return sessionRatesPerBase;
}

function normalizeCurrencyCode(code: string, caller: string): string {
  if (typeof code !== 'string') {
    throw new TypeError(`${caller}: currency code must be a string`);
  }
  const trimmed = code.trim();
  if (trimmed.length === 0) {
    throw new RangeError(`${caller}: currency code must not be empty`);
  }
  const fromSym = SYMBOL_TO_CODE[trimmed];
  if (fromSym !== undefined) return fromSym;
  return trimmed.toUpperCase();
}

/**
 * Update the session-wide offline exchange-rate table used by {@link CurrencyConvert}
 * when no explicit `rates` map is passed. Each entry gives units of that currency
 * per `1` unit of `base` (default `'USD'`).
 *
 * @param rates - Map of currency code to positive finite exchange rate
 * @param base - Base currency code whose rate is `1` (default `'USD'`)
 * @throws TypeError on non-object `rates` or non-numeric entries
 * @throws RangeError if any rate is not positive and finite
 */
export function setExchangeRates(rates: Readonly<Record<string, number>>, base = 'USD'): void {
  if (rates === null || typeof rates !== 'object' || Array.isArray(rates)) {
    throw new TypeError('setExchangeRates: rates must be a plain object');
  }
  const baseCode = normalizeCurrencyCode(base, 'setExchangeRates');
  const next: Record<string, number> = { [baseCode]: 1 };
  for (const [rawCode, rate] of Object.entries(rates)) {
    const code = normalizeCurrencyCode(rawCode, 'setExchangeRates');
    if (typeof rate !== 'number') {
      throw new TypeError(`setExchangeRates: rate for "${code}" must be a number`);
    }
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new RangeError(`setExchangeRates: rate for "${code}" must be positive and finite`);
    }
    next[code] = rate;
  }
  sessionRatesPerBase = next;
}

/**
 * Return a frozen copy of the current session exchange-rate table.
 *
 * @returns Frozen currency-code to rate map
 */
export function getExchangeRates(): Readonly<Record<string, number>> {
  return Object.freeze({ ...getActiveSessionRates() });
}

/**
 * Restore the session exchange-rate table to the built-in static reference rates.
 */
export function resetExchangeRates(): void {
  sessionRatesPerBase = null;
}

/** Options accepted by {@link CurrencyConvert}. */
export interface CurrencyConvertOptions {
  /** Custom exchange-rate table (`currency -> units per 1 base unit`). */
  readonly rates?: Readonly<Record<string, number>>;
  /** Explicit direct conversion multiplier (`1 fromCurrency = rate * toCurrency`). */
  readonly rate?: number;
  /** Optional target physical denominator unit for compound money rates (e.g. `USD/gal -> EUR/L`). */
  readonly targetPerUnit?: string;
}

/** Monetary quantity, optionally per physical unit (e.g. `USD`, `USD / kWh`, `EUR / kg`). */
export interface CurrencyAmount {
  /** Brand tag for {@link isCurrencyAmount}. */
  readonly isCurrencyAmount: true;
  /** Numeric monetary magnitude. */
  readonly amount: number;
  /** Normalized currency code (e.g. `'USD'`, `'EUR'`). */
  readonly currency: string;
  /** Currency display symbol (falls back to `currency` for custom codes). */
  readonly symbol: string;
  /** Optional physical denominator unit (e.g. `'kWh'`, `'hr'`, `'kg'`), or `null`. */
  readonly perUnit: string | null;
  /** Add another `CurrencyAmount` of the same currency and compatible physical denominator. */
  add(other: CurrencyAmount, options?: CurrencyConvertOptions): CurrencyAmount;
  /** Subtract another `CurrencyAmount`. */
  subtract(other: CurrencyAmount, options?: CurrencyConvertOptions): CurrencyAmount;
  /** Scale by a dimensionless number. */
  scale(factor: number): CurrencyAmount;
  /** Convert to another currency (and optionally another physical denominator unit). */
  to(targetCurrency: string, options?: CurrencyConvertOptions): CurrencyAmount;
  /** Format with currency code or symbol. */
  format(decimals?: number): string;
  /** String representation (e.g. `'100 USD'` or `'0.15 USD / kWh'`). */
  toString(): string;
  /** Primitive numeric amount. */
  valueOf(): number;
}

/**
 * Type guard for {@link CurrencyAmount}.
 *
 * @param value - Candidate value
 * @returns `true` if `value` was created by {@link money}
 */
export function isCurrencyAmount(value: unknown): value is CurrencyAmount {
  return (
    value !== null &&
    typeof value === 'object' &&
    'isCurrencyAmount' in value &&
    (value as { isCurrencyAmount?: unknown }).isCurrencyAmount === true
  );
}

function resolveCurrencyRate(
  fromCode: string,
  toCode: string,
  options: CurrencyConvertOptions | undefined,
  caller: string
): number {
  if (fromCode === toCode) return 1;
  if (options?.rate !== undefined) {
    if (typeof options.rate !== 'number') {
      throw new TypeError(`${caller}: options.rate must be a number`);
    }
    if (!Number.isFinite(options.rate) || options.rate <= 0) {
      throw new RangeError(`${caller}: options.rate must be positive and finite`);
    }
    return options.rate;
  }
  const table = options?.rates ?? getActiveSessionRates();
  const fromKey = Object.keys(table).find((k) => k.toUpperCase() === fromCode);
  const toKey = Object.keys(table).find((k) => k.toUpperCase() === toCode);
  if (fromKey === undefined) {
    throw new RangeError(`${caller}: no exchange rate available for currency "${fromCode}"`);
  }
  if (toKey === undefined) {
    throw new RangeError(`${caller}: no exchange rate available for currency "${toCode}"`);
  }
  const fromRate = table[fromKey]!;
  const toRate = table[toKey]!;
  if (!Number.isFinite(fromRate) || fromRate <= 0 || !Number.isFinite(toRate) || toRate <= 0) {
    throw new RangeError(`${caller}: exchange rates must be positive and finite`);
  }
  return toRate / fromRate;
}

function perUnitConversionFactor(fromPerUnit: string | null, toPerUnit: string | null): number {
  if (fromPerUnit === toPerUnit) return 1;
  if (fromPerUnit === null || toPerUnit === null) {
    throw new DimensionMismatchError(
      `Cannot convert between money rate per "${fromPerUnit ?? 'none'}" and per "${toPerUnit ?? 'none'}"`
    );
  }
  // If price is P per 1 fromUnit, then price per 1 toUnit is P * (1 toUnit in fromUnit).
  const oneToInFrom = new Unit(1, toPerUnit).toNumeric(fromPerUnit);
  return typeof oneToInFrom === 'number' ? oneToInFrom : Number(oneToInFrom);
}

/**
 * Create a monetary quantity with currency dimension (Mathcad money units),
 * optionally per physical unit (e.g. `money(0.15, 'USD', 'kWh')` for `$0.15/kWh`).
 *
 * @param amount - Monetary numeric value
 * @param currency - ISO-4217 currency code or symbol (e.g. `'USD'`, `'EUR'`, `'$'`, `'€'`)
 * @param perUnit - Optional physical denominator unit string (e.g. `'kWh'`, `'hr'`, `'L'`)
 * @returns Frozen {@link CurrencyAmount}
 * @throws TypeError if `amount` is not a number or `currency` is not a string
 */
export function money(amount: number, currency: string, perUnit?: string | null): CurrencyAmount {
  if (typeof amount !== 'number') {
    throw new TypeError('money: amount must be a number');
  }
  const code = normalizeCurrencyCode(currency, 'money');
  let normalizedPerUnit: string | null = null;
  if (perUnit !== undefined && perUnit !== null && perUnit.trim() !== '') {
    if (typeof perUnit !== 'string') {
      throw new TypeError('money: perUnit must be a string, null, or undefined');
    }
    // Validate the physical unit via Unit.parse
    normalizedPerUnit = Unit.parse(perUnit.trim()).formatUnits();
  }
  const meta = CURRENCY_META[code];
  const symbol = meta?.symbol ?? code;
  const defaultDecimals = meta?.decimals ?? 2;

  const self: CurrencyAmount = Object.freeze({
    isCurrencyAmount: true as const,
    amount,
    currency: code,
    symbol,
    perUnit: normalizedPerUnit,

    add(other: CurrencyAmount, options?: CurrencyConvertOptions): CurrencyAmount {
      if (!isCurrencyAmount(other)) {
        throw new TypeError('CurrencyAmount.add: operand must be a CurrencyAmount');
      }
      const converted =
        other.currency === code && other.perUnit === normalizedPerUnit
          ? other
          : other.to(code, { ...options, targetPerUnit: normalizedPerUnit ?? undefined });
      return money(amount + converted.amount, code, normalizedPerUnit);
    },

    subtract(other: CurrencyAmount, options?: CurrencyConvertOptions): CurrencyAmount {
      if (!isCurrencyAmount(other)) {
        throw new TypeError('CurrencyAmount.subtract: operand must be a CurrencyAmount');
      }
      const converted =
        other.currency === code && other.perUnit === normalizedPerUnit
          ? other
          : other.to(code, { ...options, targetPerUnit: normalizedPerUnit ?? undefined });
      return money(amount - converted.amount, code, normalizedPerUnit);
    },

    scale(factor: number): CurrencyAmount {
      if (typeof factor !== 'number') {
        throw new TypeError('CurrencyAmount.scale: factor must be a number');
      }
      return money(amount * factor, code, normalizedPerUnit);
    },

    to(targetCurrency: string, options?: CurrencyConvertOptions): CurrencyAmount {
      const dstCode = normalizeCurrencyCode(targetCurrency, 'CurrencyAmount.to');
      const fxRate = resolveCurrencyRate(code, dstCode, options, 'CurrencyAmount.to');
      const dstPerUnit =
        options?.targetPerUnit !== undefined
          ? options.targetPerUnit.trim() === ''
            ? null
            : Unit.parse(options.targetPerUnit.trim()).formatUnits()
          : normalizedPerUnit;
      const unitFactor = perUnitConversionFactor(normalizedPerUnit, dstPerUnit);
      return money(amount * fxRate * unitFactor, dstCode, dstPerUnit);
    },

    format(decimals?: number): string {
      const digits = decimals ?? defaultDecimals;
      const numStr = Number.isFinite(amount) ? amount.toFixed(digits) : String(amount);
      return normalizedPerUnit ? `${symbol}${numStr} / ${normalizedPerUnit}` : `${symbol}${numStr}`;
    },

    toString(): string {
      return normalizedPerUnit ? `${amount} ${code} / ${normalizedPerUnit}` : `${amount} ${code}`;
    },

    valueOf(): number {
      return amount;
    },
  });

  return self;
}

/**
 * Convert a monetary value between currencies (Wolfram `CurrencyConvert`).
 *
 * Overloads:
 * - `CurrencyConvert(amount, fromCurrency, toCurrency, options?)` -> `CurrencyAmount`
 * - `CurrencyConvert(currencyAmount, toCurrency, options?)` -> `CurrencyAmount`
 *
 * Uses explicit `options.rate` or `options.rates` when provided, otherwise falls
 * back to the session exchange-rate table ({@link setExchangeRates}).
 *
 * @param value - Monetary amount (`number` or {@link CurrencyAmount})
 * @param fromOrTo - Source currency code (when `value` is a number) or target currency code (when `value` is a `CurrencyAmount`)
 * @param toOrOptions - Target currency code (when `value` is a number) or options (when `value` is a `CurrencyAmount`)
 * @param options - Optional exchange-rate overrides
 * @returns Converted {@link CurrencyAmount}
 */
export function CurrencyConvert(
  value: CurrencyAmount,
  toCurrency: string,
  options?: CurrencyConvertOptions
): CurrencyAmount;
export function CurrencyConvert(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  options?: CurrencyConvertOptions
): CurrencyAmount;
export function CurrencyConvert(
  value: number | CurrencyAmount,
  fromOrTo: string,
  toOrOptions?: string | CurrencyConvertOptions,
  options?: CurrencyConvertOptions
): CurrencyAmount {
  if (isCurrencyAmount(value)) {
    const opts =
      toOrOptions !== undefined && typeof toOrOptions === 'object' ? toOrOptions : options;
    return value.to(fromOrTo, opts);
  }
  if (typeof value !== 'number') {
    throw new TypeError('CurrencyConvert: first argument must be a number or CurrencyAmount');
  }
  if (typeof toOrOptions !== 'string') {
    throw new TypeError(
      'CurrencyConvert: when first argument is a number, expected (amount, fromCurrency, toCurrency, options?)'
    );
  }
  const src = money(value, fromOrTo);
  return src.to(toOrOptions, options);
}

// =============================================================================
// InflationAdjust (BLS US CPI-U annual average 1913-2025, 1982-84 = 100)
// =============================================================================

const CPI_START_YEAR = 1913;

/**
 * US Bureau of Labor Statistics CPI-U annual average index (1982–84 = 100),
 * years 1913 through 2025 inclusive (113 entries).
 */
const US_CPI_U_1913_2025: readonly number[] = /* #__PURE__ */ Object.freeze([
  // 1913–1919
  9.9, 10.0, 10.1, 10.9, 12.8, 15.1, 17.3,
  // 1920–1929
  20.0, 17.9, 16.8, 17.1, 17.1, 17.5, 17.7, 17.4, 17.1, 17.1,
  // 1930–1939
  16.7, 15.2, 13.7, 13.0, 13.4, 13.7, 13.9, 14.4, 14.1, 13.9,
  // 1940–1949
  14.0, 14.7, 16.3, 17.3, 17.6, 18.0, 19.5, 22.3, 24.1, 23.8,
  // 1950–1959
  24.1, 26.0, 26.5, 26.7, 26.9, 26.8, 27.2, 28.1, 28.9, 29.1,
  // 1960–1969
  29.6, 29.9, 30.2, 30.6, 31.0, 31.5, 32.4, 33.4, 34.8, 36.7,
  // 1970–1979
  38.8, 40.5, 41.8, 44.4, 49.3, 53.8, 56.9, 60.6, 65.2, 72.6,
  // 1980–1989
  82.4, 90.9, 96.5, 99.6, 103.9, 107.6, 109.6, 113.6, 118.3, 124.0,
  // 1990–1999
  130.7, 136.2, 140.3, 144.5, 148.2, 152.4, 156.9, 160.5, 163.0, 166.6,
  // 2000–2009
  172.2, 177.1, 179.9, 184.0, 188.9, 195.3, 201.6, 207.342, 215.303, 214.537,
  // 2010–2019
  218.056, 224.939, 229.594, 232.957, 236.736, 237.017, 240.007, 245.12, 251.107, 255.657,
  // 2020–2025
  258.811, 270.97, 292.655, 304.702, 313.689, 321.5,
]);

/** Options accepted by {@link InflationAdjust}. */
export interface InflationAdjustOptions {
  /** Custom CPI table keyed by year (e.g. `{ 2000: 100, 2020: 150 }`). */
  readonly cpi?: Readonly<Record<number, number>>;
  /** Constant annual inflation rate (e.g. `0.03` for 3% per year). */
  readonly rate?: number;
}

function lookupCpi(year: number, customCpi: Readonly<Record<number, number>> | undefined): number {
  if (!Number.isFinite(year)) {
    throw new RangeError(`InflationAdjust: year must be finite (received ${year})`);
  }
  if (customCpi !== undefined) {
    if (Object.hasOwn(customCpi, year)) {
      const val = customCpi[year]!;
      if (!Number.isFinite(val) || val <= 0) {
        throw new RangeError(`InflationAdjust: CPI for year ${year} must be positive and finite`);
      }
      return val;
    }
    const years = Object.keys(customCpi)
      .map(Number)
      .filter((y) => Number.isFinite(y))
      .sort((a, b) => a - b);
    if (years.length === 0 || year < years[0]! || year > years[years.length - 1]!) {
      throw new RangeError(`InflationAdjust: year ${year} is outside custom CPI table range`);
    }
    let lo = years[0]!;
    let hi = years[years.length - 1]!;
    for (const y of years) {
      if (y <= year) lo = y;
      if (y >= year) {
        hi = y;
        break;
      }
    }
    const cLo = customCpi[lo]!;
    const cHi = customCpi[hi]!;
    if (!Number.isFinite(cLo) || cLo <= 0 || !Number.isFinite(cHi) || cHi <= 0) {
      throw new RangeError('InflationAdjust: CPI entries must be positive and finite');
    }
    if (lo === hi) return cLo;
    const t = (year - lo) / (hi - lo);
    return cLo + t * (cHi - cLo);
  }

  const maxYear = CPI_START_YEAR + US_CPI_U_1913_2025.length - 1;
  if (year < CPI_START_YEAR || year > maxYear) {
    throw new RangeError(
      `InflationAdjust: year ${year} is outside built-in US CPI-U range (${CPI_START_YEAR}–${maxYear}); pass options.cpi or options.rate`
    );
  }
  const idx = year - CPI_START_YEAR;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return US_CPI_U_1913_2025[lo]!;
  const t = idx - lo;
  return US_CPI_U_1913_2025[lo]! * (1 - t) + US_CPI_U_1913_2025[hi]! * t;
}

/**
 * Adjust a monetary amount for inflation between `fromYear` and `toYear`
 * (Wolfram `InflationAdjust`):
 * $$\text{adjusted} = \text{amount} \times \frac{\text{CPI}(\text{toYear})}{\text{CPI}(\text{fromYear})}$$
 *
 * Uses the built-in US BLS CPI-U annual average series (1913–2025) by default,
 * or a caller-supplied `options.cpi` table or constant annual `options.rate`.
 *
 * @param amount - Monetary amount (`number` or {@link CurrencyAmount})
 * @param fromYear - Base year
 * @param toYear - Target year
 * @param options - Optional custom `{ cpi }` table or constant annual `{ rate }`
 * @returns Inflation-adjusted number or {@link CurrencyAmount}
 * @throws TypeError on non-numeric amount/years
 * @throws RangeError on out-of-range year or invalid CPI/rate
 */
export function InflationAdjust(
  amount: number,
  fromYear: number,
  toYear: number,
  options?: InflationAdjustOptions
): number;
export function InflationAdjust(
  amount: CurrencyAmount,
  fromYear: number,
  toYear: number,
  options?: InflationAdjustOptions
): CurrencyAmount;
export function InflationAdjust(
  amount: number | CurrencyAmount,
  fromYear: number,
  toYear: number,
  options?: InflationAdjustOptions
): number | CurrencyAmount {
  if (typeof fromYear !== 'number' || typeof toYear !== 'number') {
    throw new TypeError('InflationAdjust: fromYear and toYear must be numbers');
  }
  const isMoney = isCurrencyAmount(amount);
  if (!isMoney && typeof amount !== 'number') {
    throw new TypeError('InflationAdjust: amount must be a number or CurrencyAmount');
  }

  let factor: number;
  if (options?.rate !== undefined) {
    if (typeof options.rate !== 'number') {
      throw new TypeError('InflationAdjust: options.rate must be a number');
    }
    if (!Number.isFinite(options.rate) || options.rate <= -1) {
      throw new RangeError('InflationAdjust: options.rate must be finite and greater than -1');
    }
    if (!Number.isFinite(fromYear) || !Number.isFinite(toYear)) {
      throw new RangeError('InflationAdjust: years must be finite');
    }
    factor = (1 + options.rate) ** (toYear - fromYear);
  } else {
    const cpiFrom = lookupCpi(fromYear, options?.cpi);
    const cpiTo = lookupCpi(toYear, options?.cpi);
    factor = cpiTo / cpiFrom;
  }

  if (isMoney) {
    return amount.scale(factor);
  }
  return amount * factor;
}
