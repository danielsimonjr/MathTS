/**
 * Business-day predicates, holiday calendars, and financial day-count conventions
 * matching Wolfram Language (`BusinessDayQ`, `DayCount`) and ISDA/ICMA fixed-income standards.
 *
 * @packageDocumentation
 */

import {
  dayOfWeekFromEpochDay,
  daysFromCivil,
  daysInMonth,
  isLeapYear,
  parseUtcDate,
} from './validation.js';
import type { FinanceDateInput, UtcDateParts } from './validation.js';

/** Built-in holiday calendar identifiers supported by `BusinessDayQ` and `DayCount`. */
export type HolidayCalendarName =
  'US' | 'UnitedStates' | 'NYSE' | 'UK' | 'UnitedKingdom' | 'TARGET' | 'None';

/** Configuration options for business-day and holiday-aware date calculations. */
export interface BusinessDayOptions {
  /** Built-in holiday calendar schedule (default `'US'`). */
  readonly calendar?: HolidayCalendarName;
  /** Additional custom holiday dates treated as non-business days. */
  readonly holidays?: readonly FinanceDateInput[];
  /**
   * Days of the week treated as weekend (`0 = Sunday .. 6 = Saturday`).
   * Defaults to `[0, 6]` (Saturday and Sunday).
   */
  readonly weekendDays?: readonly number[];
}

/**
 * Financial day-count year-fraction conventions supported by `DayCount`.
 */
export type DayCountConvention =
  | 'ACT/ACT'
  | 'Actual/Actual'
  | 'ACT/ACT ISDA'
  | 'ACT/360'
  | 'Actual/360'
  | 'ACT/365'
  | 'Actual/365'
  | 'ACT/365F'
  | '30/360'
  | '30/360 US'
  | '30U/360'
  | '30E/360'
  | '30/360 EU'
  | 'Eurobond';

/**
 * Wolfram-style calendar day types supported by `DayCount`.
 */
export type DayCountDayType =
  | 'All'
  | 'Actual'
  | 'CalendarDays'
  | 'BusinessDay'
  | 'NonBusinessDay'
  | 'Weekday'
  | 'Weekend'
  | 'Holiday'
  | 'NonHoliday'
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday';

/** Union of all day-count basis conventions and Wolfram day types accepted by `DayCount`. */
export type DayCountSpec = DayCountConvention | DayCountDayType;

const DEFAULT_WEEKEND: readonly number[] = [0, 6];

const WEEKDAY_NAME_TO_INDEX: Readonly<Record<string, number>> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

const VALID_CALENDARS = new Set<string>([
  'US',
  'UnitedStates',
  'NYSE',
  'UK',
  'UnitedKingdom',
  'TARGET',
  'None',
]);

/**
 * Computes Gregorian Easter Sunday `(year, month, day)` using the Meeus/Jones/Butcher algorithm.
 */
function easterSundayEpochDay(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return daysFromCivil(year, month, day);
}

/** Returns the epoch day of the `nth` (1-indexed) occurrence of `weekday` (`0..6`) in `(year, month)`. */
function nthWeekdayOfMonth(year: number, month: number, weekday: number, nth: number): number {
  const firstDay = daysFromCivil(year, month, 1);
  const firstDow = dayOfWeekFromEpochDay(firstDay);
  const offset = (weekday - firstDow + 7) % 7;
  return firstDay + offset + (nth - 1) * 7;
}

/** Returns the epoch day of the last occurrence of `weekday` (`0..6`) in `(year, month)`. */
function lastWeekdayOfMonth(year: number, month: number, weekday: number): number {
  const lastDay = daysFromCivil(year, month, daysInMonth(year, month));
  const lastDow = dayOfWeekFromEpochDay(lastDay);
  const offset = (lastDow - weekday + 7) % 7;
  return lastDay - offset;
}

/** Applies standard US observed-holiday shift (Saturday -> Friday, Sunday -> Monday). */
function usObserved(epochDay: number): number {
  const dow = dayOfWeekFromEpochDay(epochDay);
  if (dow === 6) return epochDay - 1;
  if (dow === 0) return epochDay + 1;
  return epochDay;
}

/** Generates the set of holiday epoch days falling in `year` for a built-in calendar. */
function calendarHolidaysForYear(year: number, calendar: HolidayCalendarName): Set<number> {
  const holidays = new Set<number>();
  if (calendar === 'None') return holidays;

  if (calendar === 'US' || calendar === 'UnitedStates' || calendar === 'NYSE') {
    const isNyse = calendar === 'NYSE';
    // New Year's Day (and next year's Jan 1 if it falls on Saturday and is observed Dec 31)
    holidays.add(usObserved(daysFromCivil(year, 1, 1)));
    const nextNewYear = daysFromCivil(year + 1, 1, 1);
    if (dayOfWeekFromEpochDay(nextNewYear) === 6) {
      holidays.add(nextNewYear - 1); // Dec 31 of `year`
    }
    // Martin Luther King Jr. Day (3rd Monday of Jan, federal since 1986, NYSE since 1998)
    if (year >= (isNyse ? 1998 : 1986)) {
      holidays.add(nthWeekdayOfMonth(year, 1, 1, 3));
    }
    // Washington's Birthday / Presidents' Day (3rd Monday of Feb)
    holidays.add(nthWeekdayOfMonth(year, 2, 1, 3));
    // Good Friday (NYSE only)
    if (isNyse) {
      holidays.add(easterSundayEpochDay(year) - 2);
    }
    // Memorial Day (last Monday of May)
    holidays.add(lastWeekdayOfMonth(year, 5, 1));
    // Juneteenth (federal since 2021, NYSE since 2022)
    if (year >= (isNyse ? 2022 : 2021)) {
      holidays.add(usObserved(daysFromCivil(year, 6, 19)));
    }
    // Independence Day (July 4)
    holidays.add(usObserved(daysFromCivil(year, 7, 4)));
    // Labor Day (1st Monday of Sep)
    holidays.add(nthWeekdayOfMonth(year, 9, 1, 1));
    if (!isNyse) {
      // Columbus Day (2nd Monday of Oct) & Veterans Day (Nov 11)
      holidays.add(nthWeekdayOfMonth(year, 10, 1, 2));
      holidays.add(usObserved(daysFromCivil(year, 11, 11)));
    }
    // Thanksgiving Day (4th Thursday of Nov)
    holidays.add(nthWeekdayOfMonth(year, 11, 4, 4));
    // Christmas Day (Dec 25)
    holidays.add(usObserved(daysFromCivil(year, 12, 25)));
    return holidays;
  }

  if (calendar === 'TARGET') {
    const easter = easterSundayEpochDay(year);
    holidays.add(daysFromCivil(year, 1, 1));
    holidays.add(easter - 2); // Good Friday
    holidays.add(easter + 1); // Easter Monday
    holidays.add(daysFromCivil(year, 5, 1)); // Labour Day
    holidays.add(daysFromCivil(year, 12, 25)); // Christmas Day
    holidays.add(daysFromCivil(year, 12, 26)); // Boxing Day / St. Stephen's Day
    return holidays;
  }

  // UK / UnitedKingdom (England & Wales bank holidays)
  const easter = easterSundayEpochDay(year);
  const ny = daysFromCivil(year, 1, 1);
  const nyDow = dayOfWeekFromEpochDay(ny);
  holidays.add(nyDow === 6 ? ny + 2 : nyDow === 0 ? ny + 1 : ny);
  holidays.add(easter - 2); // Good Friday
  holidays.add(easter + 1); // Easter Monday
  holidays.add(nthWeekdayOfMonth(year, 5, 1, 1)); // Early May Bank Holiday
  holidays.add(lastWeekdayOfMonth(year, 5, 1)); // Spring Bank Holiday
  holidays.add(lastWeekdayOfMonth(year, 8, 1)); // Summer Bank Holiday
  const xmas = daysFromCivil(year, 12, 25);
  const xmasDow = dayOfWeekFromEpochDay(xmas);
  if (xmasDow === 6) {
    // Dec 25 Sat, Dec 26 Sun -> Mon Dec 27 & Tue Dec 28
    holidays.add(xmas + 2);
    holidays.add(xmas + 3);
  } else if (xmasDow === 0) {
    // Dec 25 Sun, Dec 26 Mon -> Mon Dec 26 & Tue Dec 27
    holidays.add(xmas + 1);
    holidays.add(xmas + 2);
  } else if (xmasDow === 5) {
    // Dec 25 Fri, Dec 26 Sat -> Fri Dec 25 & Mon Dec 28
    holidays.add(xmas);
    holidays.add(xmas + 3);
  } else {
    holidays.add(xmas);
    holidays.add(xmas + 1);
  }
  return holidays;
}

/** Validates and normalizes `BusinessDayOptions`. */
function normalizeBusinessOptions(
  options: BusinessDayOptions | undefined,
  fnName: string
): {
  readonly calendar: HolidayCalendarName;
  readonly weekendSet: ReadonlySet<number>;
  readonly customHolidays: ReadonlySet<number>;
} {
  if (options !== undefined && (typeof options !== 'object' || options === null)) {
    throw new TypeError(`${fnName}: options must be an object`);
  }
  const calendar = options?.calendar ?? 'US';
  if (typeof calendar !== 'string' || !VALID_CALENDARS.has(calendar)) {
    throw new RangeError(`${fnName}: unknown holiday calendar "${String(calendar)}"`);
  }
  const weekendDays = options?.weekendDays ?? DEFAULT_WEEKEND;
  if (!Array.isArray(weekendDays)) {
    throw new TypeError(`${fnName}: weekendDays must be an array of integers 0..6`);
  }
  const weekendSet = new Set<number>();
  for (let i = 0; i < weekendDays.length; i++) {
    const d = weekendDays[i];
    if (typeof d !== 'number' || !Number.isInteger(d) || d < 0 || d > 6) {
      throw new RangeError(`${fnName}: weekendDays entries must be integers in 0..6`);
    }
    weekendSet.add(d);
  }
  const customHolidays = new Set<number>();
  if (options?.holidays !== undefined) {
    if (!Array.isArray(options.holidays)) {
      throw new TypeError(`${fnName}: holidays must be an array of dates`);
    }
    for (let i = 0; i < options.holidays.length; i++) {
      const p = parseUtcDate(options.holidays[i], `holidays[${i}]`, fnName);
      customHolidays.add(daysFromCivil(p.year, p.month, p.day));
    }
  }
  return { calendar, weekendSet, customHolidays };
}

/**
 * Tests whether a date is a business day (neither a weekend nor a holiday on the active calendar).
 *
 * Matches Wolfram Language `BusinessDayQ[date]`. Accepts JS `Date` (UTC), ISO `'YYYY-MM-DD'`
 * strings, or `[year, month, day]` tuples. Uses the US federal holiday calendar by default;
 * also supports `'NYSE'`, `'UK'`, `'TARGET'`, `'None'`, custom `holidays`, and custom `weekendDays`.
 *
 * @param date - Date to test
 * @param options - Optional holiday calendar and weekend configuration
 * @returns `true` if `date` is a business day, `false` otherwise
 * @throws `TypeError` when `date` or `options` has an invalid type
 * @throws `RangeError` when `date` is not a valid calendar date or `calendar` is unknown
 *
 * @example
 * ```ts
 * BusinessDayQ('2024-07-04') // => false (US Independence Day)
 * BusinessDayQ('2024-07-05') // => true
 * BusinessDayQ([2024, 7, 6]) // => false (Saturday)
 * ```
 */
export function BusinessDayQ(date: FinanceDateInput, options?: BusinessDayOptions): boolean {
  const parts = parseUtcDate(date, 'date', 'BusinessDayQ');
  const { calendar, weekendSet, customHolidays } = normalizeBusinessOptions(
    options,
    'BusinessDayQ'
  );
  const epochDay = daysFromCivil(parts.year, parts.month, parts.day);
  const dow = dayOfWeekFromEpochDay(epochDay);
  if (weekendSet.has(dow)) return false;
  if (customHolidays.has(epochDay)) return false;
  if (calendar !== 'None') {
    const yearHolidays = calendarHolidaysForYear(parts.year, calendar);
    if (yearHolidays.has(epochDay)) return false;
  }
  return true;
}

/** Checks whether a normalized date is the last calendar day of February. */
function isEndOfFebruary(d: UtcDateParts): boolean {
  return d.month === 2 && d.day === daysInMonth(d.year, 2);
}

/**
 * Computes the signed year fraction between two normalized UTC dates under a financial
 * day-count convention (`ACT/ACT`, `ACT/360`, `ACT/365`, `30/360 US`, `30E/360`).
 */
export function yearFractionBetween(
  start: UtcDateParts,
  end: UtcDateParts,
  convention: DayCountConvention
): number {
  const e1 = daysFromCivil(start.year, start.month, start.day);
  const e2 = daysFromCivil(end.year, end.month, end.day);
  if (e1 === e2) return 0;
  if (e2 < e1) {
    return -yearFractionBetween(end, start, convention);
  }

  switch (convention) {
    case 'ACT/360':
    case 'Actual/360':
      return (e2 - e1) / 360;

    case 'ACT/365':
    case 'Actual/365':
    case 'ACT/365F':
      return (e2 - e1) / 365;

    case 'ACT/ACT':
    case 'Actual/Actual':
    case 'ACT/ACT ISDA': {
      if (start.year === end.year) {
        return (e2 - e1) / (isLeapYear(start.year) ? 366 : 365);
      }
      const nextYearStart = daysFromCivil(start.year + 1, 1, 1);
      const endYearStart = daysFromCivil(end.year, 1, 1);
      const firstFrac = (nextYearStart - e1) / (isLeapYear(start.year) ? 366 : 365);
      const middleYears = end.year - start.year - 1;
      const lastFrac = (e2 - endYearStart) / (isLeapYear(end.year) ? 366 : 365);
      return firstFrac + middleYears + lastFrac;
    }

    case '30/360':
    case '30/360 US':
    case '30U/360': {
      let d1 = start.day;
      let d2 = end.day;
      if (isEndOfFebruary(start) && isEndOfFebruary(end)) {
        d2 = 30;
      }
      if (isEndOfFebruary(start)) {
        d1 = 30;
      }
      if (d2 === 31 && (d1 === 30 || d1 === 31)) {
        d2 = 30;
      }
      if (d1 === 31) {
        d1 = 30;
      }
      return (360 * (end.year - start.year) + 30 * (end.month - start.month) + (d2 - d1)) / 360;
    }

    case '30E/360':
    case '30/360 EU':
    case 'Eurobond': {
      const d1 = Math.min(start.day, 30);
      const d2 = Math.min(end.day, 30);
      return (360 * (end.year - start.year) + 30 * (end.month - start.month) + (d2 - d1)) / 360;
    }
  }
}

const DAY_COUNT_CONVENTIONS = new Set<string>([
  'ACT/ACT',
  'Actual/Actual',
  'ACT/ACT ISDA',
  'ACT/360',
  'Actual/360',
  'ACT/365',
  'Actual/365',
  'ACT/365F',
  '30/360',
  '30/360 US',
  '30U/360',
  '30E/360',
  '30/360 EU',
  'Eurobond',
]);

function isDayCountConvention(value: string): value is DayCountConvention {
  return DAY_COUNT_CONVENTIONS.has(value);
}

/** Counts occurrences of a specific weekday `targetDow` (`0..6`) in `(e1, e2]` (`e2 > e1`) in `O(1)`. */
function countWeekdayInHalfOpen(e1: number, e2: number, targetDow: number): number {
  const totalDays = e2 - e1;
  const fullWeeks = Math.floor(totalDays / 7);
  const rem = totalDays - fullWeeks * 7;
  let count = fullWeeks;
  const startDow = dayOfWeekFromEpochDay(e1 + 1);
  for (let i = 0; i < rem; i++) {
    if ((startDow + i) % 7 === targetDow) count++;
  }
  return count;
}

/**
 * Counts days or computes the financial day-count year fraction between `date1` and `date2`.
 *
 * Supports both:
 * 1. **Financial day-count conventions** (returns signed year fraction):
 *    - `'ACT/ACT'` / `'Actual/Actual'` / `'ACT/ACT ISDA'` (ISDA leap-year split)
 *    - `'ACT/360'` / `'Actual/360'`
 *    - `'ACT/365'` / `'Actual/365'` / `'ACT/365F'`
 *    - `'30/360'` / `'30/360 US'` / `'30U/360'` (US Bond Basis / NASD)
 *    - `'30E/360'` / `'30/360 EU'` / `'Eurobond'` (European 30E/360)
 * 2. **Wolfram `DayCount` day types** (returns signed integer day count in `(date1, date2]`):
 *    - omitted / `'All'` / `'Actual'` / `'CalendarDays'` (exact calendar day difference)
 *    - `'BusinessDay'`, `'NonBusinessDay'`, `'Weekday'`, `'Weekend'`, `'Holiday'`, `'NonHoliday'`
 *    - `'Sunday'`, `'Monday'`, `'Tuesday'`, `'Wednesday'`, `'Thursday'`, `'Friday'`, `'Saturday'`
 *
 * @param date1 - Start date
 * @param date2 - End date
 * @param conventionOrDayType - Day-count basis convention or Wolfram day type (default `'All'`)
 * @param options - Holiday calendar / weekend options (used for business-day and holiday counts)
 * @returns Signed year fraction (for day-count conventions) or signed integer day count
 * @throws `TypeError` when dates or options have invalid types
 * @throws `RangeError` when dates are invalid or `conventionOrDayType` is unrecognized
 *
 * @example
 * ```ts
 * DayCount('2024-01-01', '2024-07-01', 'ACT/360')     // => 182 / 360
 * DayCount('2024-01-01', '2024-07-01', '30/360 US')   // => 0.5
 * DayCount('2024-07-01', '2024-07-08', 'BusinessDay') // => 4 (excludes Jul 4 + weekend)
 * ```
 */
export function DayCount(
  date1: FinanceDateInput,
  date2: FinanceDateInput,
  conventionOrDayType: DayCountSpec = 'All',
  options?: BusinessDayOptions
): number {
  const start = parseUtcDate(date1, 'date1', 'DayCount');
  const end = parseUtcDate(date2, 'date2', 'DayCount');

  if (typeof conventionOrDayType !== 'string') {
    throw new TypeError(
      `DayCount: expected conventionOrDayType to be a string, got ${typeof conventionOrDayType}`
    );
  }

  if (isDayCountConvention(conventionOrDayType)) {
    return yearFractionBetween(start, end, conventionOrDayType);
  }

  const e1 = daysFromCivil(start.year, start.month, start.day);
  const e2 = daysFromCivil(end.year, end.month, end.day);

  if (
    conventionOrDayType === 'All' ||
    conventionOrDayType === 'Actual' ||
    conventionOrDayType === 'CalendarDays'
  ) {
    return e2 - e1;
  }

  if (e1 === e2) return 0;
  const sign = e2 > e1 ? 1 : -1;
  const lo = sign > 0 ? e1 : e2;
  const hi = sign > 0 ? e2 : e1;
  const loYear = sign > 0 ? start.year : end.year;
  const hiYear = sign > 0 ? end.year : start.year;

  if (conventionOrDayType in WEEKDAY_NAME_TO_INDEX) {
    return sign * countWeekdayInHalfOpen(lo, hi, WEEKDAY_NAME_TO_INDEX[conventionOrDayType]);
  }

  const { calendar, weekendSet, customHolidays } = normalizeBusinessOptions(options, 'DayCount');

  let weekendCount = 0;
  for (const dow of weekendSet) {
    weekendCount += countWeekdayInHalfOpen(lo, hi, dow);
  }
  const totalDays = hi - lo;
  const weekdayCount = totalDays - weekendCount;

  if (conventionOrDayType === 'Weekend') {
    return sign * weekendCount;
  }
  if (conventionOrDayType === 'Weekday') {
    return sign * weekdayCount;
  }

  if (
    conventionOrDayType === 'Holiday' ||
    conventionOrDayType === 'NonHoliday' ||
    conventionOrDayType === 'BusinessDay' ||
    conventionOrDayType === 'NonBusinessDay'
  ) {
    if (hiYear - loYear > 100_000) {
      throw new RangeError('DayCount: date span exceeds 100,000 years for holiday counting');
    }
    const allHolidays = new Set<number>();
    if (calendar !== 'None') {
      for (let y = loYear; y <= hiYear; y++) {
        for (const h of calendarHolidaysForYear(y, calendar)) {
          if (h > lo && h <= hi) allHolidays.add(h);
        }
      }
    }
    for (const h of customHolidays) {
      if (h > lo && h <= hi) allHolidays.add(h);
    }

    if (conventionOrDayType === 'Holiday') {
      return sign * allHolidays.size;
    }
    if (conventionOrDayType === 'NonHoliday') {
      return sign * (totalDays - allHolidays.size);
    }

    let weekdayHolidays = 0;
    for (const h of allHolidays) {
      if (!weekendSet.has(dayOfWeekFromEpochDay(h))) {
        weekdayHolidays++;
      }
    }
    const businessDays = weekdayCount - weekdayHolidays;
    if (conventionOrDayType === 'BusinessDay') {
      return sign * businessDays;
    }
    return sign * (totalDays - businessDays);
  }

  throw new RangeError(`DayCount: unsupported convention or day type "${conventionOrDayType}"`);
}
