/**
 * Internal validation, numerically stable compounding primitives, root-finding,
 * Gauss-Legendre quadrature, and UTC calendar helpers shared across finance modules.
 *
 * @packageDocumentation
 */

import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { erfcScalar } from '@danielsimonjr/mathts-core/special';

/**
 * Payment timing indicator for time-value-of-money calculations:
 * `0` = end of period (ordinary annuity, default),
 * `1` = beginning of period (annuity due).
 */
export type PaymentTiming = 0 | 1;

/**
 * Supported calendar date input forms for financial calendar and instrument APIs:
 * a JS `Date` (interpreted in UTC), an ISO-8601 date string (`'YYYY-MM-DD'`),
 * or a `[year, month, day]` tuple with 1-indexed month (`1..12`) and day (`1..31`).
 */
export type FinanceDateInput = Date | string | readonly [number, number, number];

/** Normalized UTC calendar date components. */
export interface UtcDateParts {
  /** Full Gregorian calendar year (e.g., 2026). */
  readonly year: number;
  /** Calendar month, 1-indexed (`1..12`). */
  readonly month: number;
  /** Day of month, 1-indexed (`1..31`). */
  readonly day: number;
}

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

/** Positive half of the 16-point Gauss-Legendre nodes on `[-1, 1]`. */
const GL16_NODES = [
  0.09501250983763744, 0.2816035507792589, 0.45801677765722737, 0.6178762444026438,
  0.755404408355003, 0.8656312023878318, 0.9445750230732326, 0.9894009349916499,
] as const;

/** Corresponding weights for the 16-point Gauss-Legendre rule on `[-1, 1]`. */
const GL16_WEIGHTS = [
  0.18945061045506864, 0.18260341504492364, 0.16915651939500265, 0.1495959888165767,
  0.12462897125553407, 0.0951585116824926, 0.062253523938647456, 0.027152459411754176,
] as const;

/**
 * Validates that a value has runtime type `'number'`.
 *
 * @param value - Value to validate
 * @param name - Parameter name for error diagnostics
 * @param fnName - Calling function name for error diagnostics
 * @returns The validated number
 * @throws `TypeError` when `value` is not a number
 */
export function assertFinanceNumber(value: unknown, name: string, fnName: string): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fnName}: expected ${name} to be a number, got ${typeof value}`);
  }
  return value;
}

/**
 * Validates an optional numeric parameter, applying a default when `undefined`.
 *
 * @param value - Optional value to validate
 * @param defaultValue - Fallback when `value === undefined`
 * @param name - Parameter name
 * @param fnName - Calling function name
 * @returns The validated number or default
 * @throws `TypeError` when `value` is defined and not a number
 */
export function assertOptionalNumber(
  value: unknown,
  defaultValue: number,
  name: string,
  fnName: string
): number {
  if (value === undefined) return defaultValue;
  return assertFinanceNumber(value, name, fnName);
}

/**
 * Validates that a value is an array (or `Float64Array`) of numbers.
 *
 * @param value - Value to validate
 * @param name - Parameter name
 * @param fnName - Calling function name
 * @returns Array of numbers
 * @throws `TypeError` when `value` is not a numeric array
 */
export function assertNumberArray(value: unknown, name: string, fnName: string): readonly number[] {
  if (value instanceof Float64Array) {
    return Array.from(value);
  }
  if (!Array.isArray(value)) {
    throw new TypeError(`${fnName}: expected ${name} to be an array of numbers`);
  }
  for (let i = 0; i < value.length; i++) {
    if (typeof value[i] !== 'number') {
      throw new TypeError(
        `${fnName}: expected ${name}[${i}] to be a number, got ${typeof value[i]}`
      );
    }
  }
  return value;
}

/**
 * Validates payment timing (`0` or `1`) after `NaN` handling.
 *
 * @param value - Timing value (must be `0` or `1`)
 * @param fnName - Calling function name
 * @returns Validated `0 | 1` timing indicator
 * @throws `RangeError` when `value` is neither `0` nor `1`
 */
export function assertPaymentTiming(value: number, fnName: string): PaymentTiming {
  if (value !== 0 && value !== 1) {
    throw new RangeError(`${fnName}: type must be 0 (end of period) or 1 (beginning of period)`);
  }
  return value;
}

/**
 * Returns `true` when any argument is `NaN`.
 *
 * @param values - Numbers to inspect
 * @returns `true` if at least one value is `NaN`
 */
export function anyFinanceNaN(...values: number[]): boolean {
  for (let i = 0; i < values.length; i++) {
    if (Number.isNaN(values[i])) return true;
  }
  return false;
}

/**
 * Normalizes `-0` to `+0` while preserving all other numbers including `NaN`.
 *
 * @param x - Value to normalize
 * @returns `0` when `x === 0`, otherwise `x`
 */
export function normalizeZero(x: number): number {
  return x === 0 ? 0 : x;
}

/**
 * Computes `(1 + rate)^nper` accurately using `exp(nper * log1p(rate))` for `rate > -1`.
 *
 * @param rate - Periodic interest rate
 * @param nper - Number of compounding periods
 * @returns Compound growth factor `(1 + rate)^nper`
 */
export function compoundFactor(rate: number, nper: number): number {
  if (Number.isNaN(rate) || Number.isNaN(nper)) return NaN;
  if (rate === 0 || nper === 0) return 1;
  if (rate > -1) {
    return Math.exp(nper * Math.log1p(rate));
  }
  if (rate === -1) {
    return Math.pow(0, nper);
  }
  return Math.pow(1 + rate, nper);
}

/**
 * Computes `(1 + rate)^nper - 1` without catastrophic cancellation near `rate = 0`.
 *
 * @param rate - Periodic interest rate
 * @param nper - Number of compounding periods
 * @returns Net compound growth `(1 + rate)^nper - 1`
 */
export function compoundFactorMinus1(rate: number, nper: number): number {
  if (Number.isNaN(rate) || Number.isNaN(nper)) return NaN;
  if (rate === 0 || nper === 0) return 0;
  if (rate > -1) {
    return Math.expm1(nper * Math.log1p(rate));
  }
  return Math.pow(1 + rate, nper) - 1;
}

/**
 * Computes the future-value annuity factor `((1 + rate)^nper - 1) / rate`
 * accurately down to `rate = 0` via `expm1(nper * log1p(rate)) / rate`.
 *
 * @param rate - Periodic interest rate
 * @param nper - Number of compounding periods
 * @returns Future-value annuity factor
 */
export function annuityFactor(rate: number, nper: number): number {
  if (Number.isNaN(rate) || Number.isNaN(nper)) return NaN;
  if (rate === 0) return nper;
  if (rate > -1) {
    return Math.expm1(nper * Math.log1p(rate)) / rate;
  }
  return (Math.pow(1 + rate, nper) - 1) / rate;
}

/**
 * Computes the present-value annuity factor `(1 - (1 + rate)^(-nper)) / rate`
 * accurately down to `rate = 0` via `-expm1(-nper * log1p(rate)) / rate`.
 *
 * @param rate - Periodic interest rate
 * @param nper - Number of compounding periods
 * @returns Present-value annuity factor
 */
export function pvAnnuityFactor(rate: number, nper: number): number {
  if (Number.isNaN(rate) || Number.isNaN(nper)) return NaN;
  if (rate === 0) return nper;
  if (rate > -1) {
    return -Math.expm1(-nper * Math.log1p(rate)) / rate;
  }
  return (1 - Math.pow(1 + rate, -nper)) / rate;
}

/**
 * Standard normal probability density function `phi(x)`.
 *
 * @param x - Real argument
 * @returns Density value `exp(-x^2 / 2) / sqrt(2 * pi)`
 */
export function stdNormalPdf(x: number): number {
  return INV_SQRT_2PI * Math.exp(-0.5 * x * x);
}

/**
 * Standard normal cumulative distribution function `Phi(x)` with full f64 tail accuracy.
 *
 * @param x - Real argument
 * @returns Cumulative probability `P(Z <= x)`
 */
export function stdNormalCdf(x: number): number {
  return 0.5 * erfcScalar(-x * Math.SQRT1_2);
}

/**
 * Composite 16-point Gauss-Legendre quadrature of `f` on `[a, b]`.
 *
 * @param f - Integrand function
 * @param a - Lower integration limit
 * @param b - Upper integration limit
 * @param panels - Number of uniform subintervals (default `8`)
 * @returns Numerical integral approximation
 */
export function gaussLegendreIntegrate(
  f: (x: number) => number,
  a: number,
  b: number,
  panels = 8
): number {
  if (a === b) return 0;
  const h = (b - a) / panels;
  let total = 0;
  for (let p = 0; p < panels; p++) {
    const lo = a + p * h;
    const mid = lo + 0.5 * h;
    const half = 0.5 * h;
    let panelSum = 0;
    for (let k = 0; k < GL16_NODES.length; k++) {
      const dx = half * GL16_NODES[k];
      panelSum += GL16_WEIGHTS[k] * (f(mid - dx) + f(mid + dx));
    }
    total += half * panelSum;
  }
  return total;
}

/**
 * Brent's bracketing root-finder for a continuous 1D function on `[a, b]` with `f(a) * f(b) <= 0`.
 *
 * @param f - Objective function
 * @param a - Lower bracket endpoint
 * @param b - Upper bracket endpoint
 * @param tol - Convergence tolerance (default `1e-13`)
 * @param maxIter - Maximum iterations (default `200`)
 * @returns Approximate root in `[a, b]`
 * @throws `NumericError` when the interval does not bracket a root or fails to converge
 */
export function brentRoot(
  f: (x: number) => number,
  a: number,
  b: number,
  tol = 1e-13,
  maxIter = 200
): number {
  let xa = a;
  let xb = b;
  let fa = f(xa);
  let fb = f(xb);

  if (fa === 0) return xa;
  if (fb === 0) return xb;
  if (!Number.isFinite(fa) || !Number.isFinite(fb) || fa * fb > 0) {
    throw new NumericError({
      reason: 'convergence',
      message: 'brentRoot: interval does not bracket a sign change',
    });
  }

  let xc = xa;
  let fc = fa;
  let d = xb - xa;
  let e = d;

  for (let iter = 0; iter < maxIter; iter++) {
    if (fb * fc > 0) {
      xc = xa;
      fc = fa;
      d = xb - xa;
      e = d;
    }
    if (Math.abs(fc) < Math.abs(fb)) {
      xa = xb;
      xb = xc;
      xc = xa;
      fa = fb;
      fb = fc;
      fc = fa;
    }

    const tol1 = 2 * Number.EPSILON * Math.abs(xb) + 0.5 * tol;
    const xm = 0.5 * (xc - xb);

    if (Math.abs(xm) <= tol1 || fb === 0) {
      return xb;
    }

    if (Math.abs(e) >= tol1 && Math.abs(fa) > Math.abs(fb)) {
      const s = fb / fa;
      let p: number;
      let q: number;
      if (xa === xc) {
        p = 2 * xm * s;
        q = 1 - s;
      } else {
        const qRatio = fa / fc;
        const rRatio = fb / fc;
        p = s * (2 * xm * qRatio * (qRatio - rRatio) - (xb - xa) * (rRatio - 1));
        q = (qRatio - 1) * (rRatio - 1) * (s - 1);
      }
      if (p > 0) q = -q;
      else p = -p;

      if (2 * p < Math.min(3 * xm * q - Math.abs(tol1 * q), Math.abs(e * q))) {
        e = d;
        d = p / q;
      } else {
        d = xm;
        e = d;
      }
    } else {
      d = xm;
      e = d;
    }

    xa = xb;
    fa = fb;
    if (Math.abs(d) > tol1) {
      xb += d;
    } else {
      xb += xm > 0 ? tol1 : -tol1;
    }
    fb = f(xb);
  }

  return xb;
}

/**
 * Solves `f(x) = 0` on `(lowerBound, upperBound]` via safeguarded Newton-Raphson
 * with geometric bracket search + Brent fallback.
 *
 * @param f - Objective function
 * @param fprime - Analytical derivative of `f`
 * @param guess - Initial iterate
 * @param lowerBound - Strict lower domain bound (e.g., `-1` for interest rates)
 * @param scale - Characteristic objective magnitude for residual verification
 * @param fnName - Calling function name for diagnostics
 * @returns Approximate root
 * @throws `NumericError` when no real root can be isolated
 */
export function solveFinancialRoot(
  f: (x: number) => number,
  fprime: (x: number) => number,
  guess: number,
  lowerBound: number,
  scale: number,
  fnName: string
): number {
  const residTol = 1e-12 * Math.max(1, scale);
  const stepTol = 1e-13;

  // Phase 1: Safeguarded Newton-Raphson starting from guess
  let x = guess > lowerBound ? guess : lowerBound + 0.1;
  for (let iter = 0; iter < 100; iter++) {
    const fx = f(x);
    if (!Number.isFinite(fx)) break;
    if (Math.abs(fx) <= residTol) {
      return normalizeZero(x);
    }
    const dfx = fprime(x);
    if (!Number.isFinite(dfx) || Math.abs(dfx) < 1e-300) break;

    let step = fx / dfx;
    // Damp steps that would jump across the domain barrier
    let next = x - step;
    if (next <= lowerBound) {
      next = 0.5 * (x + lowerBound);
      step = x - next;
    }
    if (Math.abs(next) > 1e8) break;
    x = next;
    if (Math.abs(step) <= stepTol * Math.max(1, Math.abs(x))) {
      const check = f(x);
      if (Number.isFinite(check) && Math.abs(check) <= 1e-8 * Math.max(1, scale)) {
        return normalizeZero(x);
      }
      break;
    }
  }

  // Phase 2: Dense geometric grid scan on (lowerBound, 1e6] for sign changes
  const grid: number[] = [];
  const negDeltas = [
    1e-9, 1e-7, 1e-5, 1e-4, 1e-3, 5e-3, 1e-2, 0.02, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8,
    0.85, 0.9, 0.95, 0.98, 0.99, 0.999,
  ];
  for (let i = 0; i < negDeltas.length; i++) {
    grid.push(lowerBound + negDeltas[i]);
  }
  const posGrid = [
    0, 1e-6, 1e-4, 1e-3, 5e-3, 0.01, 0.02, 0.03, 0.05, 0.07, 0.1, 0.15, 0.2, 0.3, 0.5, 0.75, 1, 1.5,
    2, 3, 5, 10, 20, 50, 100, 500, 1000, 1e4, 1e5, 1e6,
  ];
  for (let i = 0; i < posGrid.length; i++) {
    if (posGrid[i] > lowerBound) grid.push(posGrid[i]);
  }
  if (guess > lowerBound && guess < 1e6) {
    grid.push(guess);
  }
  grid.sort((u, v) => u - v);

  // Deduplicate and collect all sign-change brackets
  const brackets: Array<readonly [number, number]> = [];
  let prevX = grid[0];
  let prevF = f(prevX);
  if (prevF === 0) return normalizeZero(prevX);

  for (let i = 1; i < grid.length; i++) {
    const curX = grid[i];
    if (curX <= prevX) continue;
    const curF = f(curX);
    if (curF === 0) return normalizeZero(curX);
    if (Number.isFinite(prevF) && Number.isFinite(curF) && prevF * curF < 0) {
      brackets.push([prevX, curX]);
    }
    prevX = curX;
    prevF = curF;
  }

  if (brackets.length === 0) {
    throw new NumericError({
      reason: 'convergence',
      message: `${fnName}: failed to find a real root (no sign change in domain)`,
    });
  }

  // Pick the bracket closest to the user's guess (or 0 if guess is out of domain)
  const target = guess > lowerBound ? guess : 0;
  let best = brackets[0];
  let bestDist = Math.abs(0.5 * (best[0] + best[1]) - target);
  for (let i = 1; i < brackets.length; i++) {
    const mid = 0.5 * (brackets[i][0] + brackets[i][1]);
    const dist = Math.abs(mid - target);
    if (dist < bestDist) {
      bestDist = dist;
      best = brackets[i];
    }
  }

  return normalizeZero(brentRoot(f, best[0], best[1], 1e-14, 200));
}

/**
 * Returns `true` when `year` is a Gregorian leap year.
 *
 * @param year - Integer Gregorian year
 * @returns Whether `year` has 366 days
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns the number of calendar days in `(year, month)` (`month` is 1-indexed `1..12`).
 *
 * @param year - Integer Gregorian year
 * @param month - 1-indexed calendar month (`1..12`)
 * @returns Number of days in that month (`28..31`)
 */
export function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

/**
 * Converts a Gregorian calendar date `(year, month, day)` to signed days since `1970-01-01`
 * using Howard Hinnant's exact civil-date formula (works for all Gregorian years without
 * `Date.UTC`'s 0..99 remapping).
 *
 * @param year - Integer Gregorian year
 * @param month - 1-indexed month (`1..12`)
 * @param day - 1-indexed day (`1..31`)
 * @returns Signed integer day offset from `1970-01-01`
 */
export function daysFromCivil(year: number, month: number, day: number): number {
  const yr = month <= 2 ? year - 1 : year;
  const era = Math.floor(yr / 400);
  const yoe = yr - era * 400;
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/**
 * Returns the day of week (`0 = Sunday, 1 = Monday, ..., 6 = Saturday`) for an epoch day.
 *
 * @param epochDay - Days since `1970-01-01` (Thursday)
 * @returns Integer weekday in `0..6`
 */
export function dayOfWeekFromEpochDay(epochDay: number): number {
  return (((epochDay + 4) % 7) + 7) % 7;
}

/**
 * Validates and converts a `FinanceDateInput` (`Date`, ISO string, or `[y, m, d]`)
 * into normalized UTC calendar date parts.
 *
 * @param input - Date input to parse
 * @param name - Parameter name for error diagnostics
 * @param fnName - Calling function name
 * @returns Normalized `{ year, month, day }`
 * @throws `TypeError` when `input` is not a supported date type
 * @throws `RangeError` when `input` does not represent a valid Gregorian calendar date
 */
export function parseUtcDate(input: unknown, name: string, fnName: string): UtcDateParts {
  if (input instanceof Date) {
    const ms = input.getTime();
    if (!Number.isFinite(ms)) {
      throw new RangeError(`${fnName}: ${name} is an invalid Date`);
    }
    return {
      year: input.getUTCFullYear(),
      month: input.getUTCMonth() + 1,
      day: input.getUTCDate(),
    };
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    const isoMatch = /^(-?\d{1,6})-(\d{1,2})-(\d{1,2})(?:$|T.*$)/.exec(trimmed);
    if (isoMatch) {
      const year = Number(isoMatch[1]);
      const month = Number(isoMatch[2]);
      const day = Number(isoMatch[3]);
      return validateCalendarParts(year, month, day, name, fnName);
    }
    const parsed = new Date(trimmed);
    if (!Number.isFinite(parsed.getTime())) {
      throw new RangeError(`${fnName}: cannot parse ${name} date string "${input}"`);
    }
    return {
      year: parsed.getUTCFullYear(),
      month: parsed.getUTCMonth() + 1,
      day: parsed.getUTCDate(),
    };
  }

  if (Array.isArray(input)) {
    if (input.length !== 3) {
      throw new RangeError(`${fnName}: ${name} date tuple must have length 3 ([year, month, day])`);
    }
    const [y, m, d] = input;
    if (typeof y !== 'number' || typeof m !== 'number' || typeof d !== 'number') {
      throw new TypeError(`${fnName}: ${name} date tuple elements must be numbers`);
    }
    return validateCalendarParts(y, m, d, name, fnName);
  }

  throw new TypeError(
    `${fnName}: expected ${name} to be a Date, ISO string, or [year, month, day] tuple`
  );
}

/** Validates Gregorian `(year, month, day)` bounds. */
function validateCalendarParts(
  year: number,
  month: number,
  day: number,
  name: string,
  fnName: string
): UtcDateParts {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new RangeError(`${fnName}: ${name} year, month, and day must be finite integers`);
  }
  if (month < 1 || month > 12) {
    throw new RangeError(`${fnName}: ${name} month ${month} is out of range 1..12`);
  }
  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) {
    throw new RangeError(
      `${fnName}: ${name} day ${day} is out of range 1..${maxDay} for ${year}-${month}`
    );
  }
  return { year, month, day };
}

/**
 * Checks whether an unknown value looks like a `FinanceDateInput` (`Date`, string, or 3-tuple).
 *
 * @param value - Candidate value
 * @returns `true` if `value` is a `Date`, string, or array
 */
export function isDateLike(value: unknown): value is FinanceDateInput {
  return value instanceof Date || typeof value === 'string' || Array.isArray(value);
}

/**
 * Converts normalized UTC date parts to a `Date` at `00:00:00.000Z`.
 *
 * @param parts - Normalized date parts
 * @returns UTC `Date` object
 */
export function utcPartsToDate(parts: UtcDateParts): Date {
  const dt = new Date(0);
  dt.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  dt.setUTCHours(0, 0, 0, 0);
  return dt;
}
