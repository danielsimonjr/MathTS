/**
 * Angles, lengths and times in the mixed notation of a drawing or a clock: `45° 30' 15"`,
 * `6' 4-1/2"` and `1:30:15`, and the system time (Mathcad `DMS`, `FIF`, `hhmmss`, `time`).
 *
 * @packageDocumentation
 */

import { Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import { isUnitValue } from '@danielsimonjr/mathts-matrix/internal';
import { dmsList } from '@danielsimonjr/mathts-trigonometry';

/** Digits after the point of the last part of a mixed notation. */
export interface MixedNotationOptions {
  /** Default 6; zeros at the end are left out. */
  digits?: number;
}

/** Read the size of a quantity in `unit`, or of a plain number that is in that unit already. */
function sizeIn(fn: string, value: unknown, unit: 'deg' | 's' | 'in'): number {
  const takesNumber = unit !== 'in';
  const size = isUnitValue(value) ? value.toNumber(unit) : value;
  if (typeof size !== 'number' || (typeof value === 'number' && !takesNumber)) {
    const kind = { deg: 'an angle or a number of degrees', s: 'a time or a number of seconds' };
    throw new TypeError(`${fn}: expected ${unit === 'in' ? 'a length with a unit' : kind[unit]}`);
  }
  if (!Number.isFinite(size)) throw new RangeError(`${fn}: the value must be finite`);
  return size;
}

function checkDigits(fn: string, digits: number): void {
  if (!Number.isInteger(digits) || digits < 0 || digits > 15) {
    throw new RangeError(`${fn}: digits must be an integer from 0 to 15`);
  }
}

/** Split a size into parts of 60, with the last part rounded and no part of 60 left over. */
function sexagesimal(size: number, digits: number): [number, number, string] {
  const [first, minutes, seconds] = dmsList(Math.abs(size));
  let [whole, minute, last] = [first, minutes, Number(seconds.toFixed(digits))];
  if (last >= 60) [last, minute] = [0, minute + 1];
  if (minute >= 60) [minute, whole] = [0, whole + 1];
  return [whole, minute, String(last)];
}

/**
 * Write an angle in degrees, minutes and seconds.
 *
 * @param angle - A quantity with a unit of angle, or a number of degrees
 * @param options - `{ digits }`: digits after the point of the seconds. Default 6
 *
 * @example
 * ```ts
 * formatDMS(unit(45.50416666666667, 'deg')); // 45° 30' 15"
 * formatDMS(-0.5); // -0° 30' 0"
 * ```
 */
export function formatDMS(
  angle: number | UnitInstance,
  options: MixedNotationOptions = {}
): string {
  const { digits = 6 } = options;
  checkDigits('formatDMS', digits);
  const size = sizeIn('formatDMS', angle, 'deg');
  const [degrees, minutes, seconds] = sexagesimal(size, digits);
  return `${size < 0 ? '-' : ''}${degrees}° ${minutes}' ${seconds}"`;
}

/**
 * Write a time in hours, minutes and seconds.
 *
 * @param time - A quantity with a unit of time, or a number of seconds
 * @param options - `{ digits }`: digits after the point of the seconds. Default 6
 *
 * @example
 * ```ts
 * formatClockTime(unit(1.5, 'hour')); // 1:30:00
 * ```
 */
export function formatClockTime(
  time: number | UnitInstance,
  options: MixedNotationOptions = {}
): string {
  const { digits = 6 } = options;
  checkDigits('formatClockTime', digits);
  const size = sizeIn('formatClockTime', time, 's');
  const [hours, minutes, seconds] = sexagesimal(size / 3600, digits);
  const two = (part: string): string => (/^\d(\.|$)/.test(part) ? `0${part}` : part);
  return `${size < 0 ? '-' : ''}${hours}:${two(String(minutes))}:${two(seconds)}`;
}

/**
 * Read a time from `hours:minutes:seconds` or `minutes:seconds`.
 *
 * @param text - Such as `"1:30:15.5"`; a sign in front makes the whole time negative
 * @returns The time in seconds, as a quantity
 * @throws RangeError when the text is no time, or a part after the first is 60 or more
 */
export function parseClockTime(text: string): UnitInstance {
  if (typeof text !== 'string') throw new TypeError('parseClockTime: expected a text');
  const match = /^\s*([+-]?)(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)\s*$/.exec(text);
  if (match === null) throw new RangeError(`parseClockTime: "${text}" is not h:mm:ss or mm:ss`);
  const [, sign, hours, minutes, seconds] = match;
  if (Number(seconds) >= 60 || (hours !== undefined && Number(minutes) >= 60)) {
    throw new RangeError(`parseClockTime: minutes and seconds must be below 60 in "${text}"`);
  }
  const size = Number(hours ?? 0) * 3600 + Number(minutes) * 60 + Number(seconds);
  return new Unit(sign === '-' ? -size : size, 's');
}

/** Options of {@link formatFeetInches}. */
export interface FeetInchesOptions {
  /** The finest fraction of an inch: 2, 4, 8, ... Default 64. The fraction is reduced. */
  denominator?: number;
}

/**
 * Write a length in feet, inches and a fraction of an inch.
 *
 * @param length - A quantity with a unit of length
 * @param options - `{ denominator }`: the length is rounded to this part of an inch. Default 64
 *
 * @example
 * ```ts
 * formatFeetInches(unit(76.5, 'in')); // 6' 4-1/2"
 * ```
 */
export function formatFeetInches(length: UnitInstance, options: FeetInchesOptions = {}): string {
  const { denominator = 64 } = options;
  if (!Number.isInteger(denominator) || denominator < 1 || denominator > 65536) {
    throw new RangeError('formatFeetInches: denominator must be an integer from 1 to 65536');
  }
  const size = sizeIn('formatFeetInches', length, 'in');
  const parts = Math.round(Math.abs(size) * denominator);
  if (!Number.isSafeInteger(parts)) {
    throw new RangeError('formatFeetInches: the length is too large for this denominator');
  }
  const inches = Math.floor(parts / denominator);
  let [top, bottom] = [parts % denominator, denominator];
  while (top > 0 && top % 2 === 0 && bottom % 2 === 0) [top, bottom] = [top / 2, bottom / 2];
  for (let k = 3; top > 0 && k <= top; k += 2) {
    while (top % k === 0 && bottom % k === 0) [top, bottom] = [top / k, bottom / k];
  }
  const fraction = top === 0 ? '' : `${top}/${bottom}`;
  const inch = inches % 12;
  const shown = fraction === '' ? `${inch}` : inch === 0 ? fraction : `${inch}-${fraction}`;
  const sign = size < 0 && parts > 0 ? '-' : '';
  return `${sign}${Math.floor(inches / 12)}' ${shown}"`;
}

/**
 * Read a length from feet, inches and a fraction: `6' 4-1/2"`, `6' 4 1/2"`, `4.5"` or `6'`.
 *
 * @param text - The length; a sign in front makes the whole length negative
 * @returns The length in inches, as a quantity
 * @throws RangeError when the text is no such length
 */
export function parseFeetInches(text: string): UnitInstance {
  if (typeof text !== 'string') throw new TypeError('parseFeetInches: expected a text');
  const match =
    /^\s*([+-]?)\s*(?:(\d+(?:\.\d+)?)\s*['\u2032])?\s*-?\s*(?:(?:(\d+(?:\.\d+)?)(?!\s*\/|\d))?(?:\s*-?\s*(\d+)\/(\d+))?\s*(?:"|''|\u2033))?\s*$/.exec(
      text
    );
  const [, sign, feet, inches, top, bottom] = match ?? [];
  if (match === null || (feet === undefined && inches === undefined && top === undefined)) {
    throw new RangeError(`parseFeetInches: "${text}" is not a length such as 6' 4-1/2"`);
  }
  if (bottom !== undefined && Number(bottom) === 0) {
    throw new RangeError(`parseFeetInches: the fraction in "${text}" has the denominator 0`);
  }
  const fraction = top === undefined ? 0 : Number(top) / Number(bottom);
  const size = Number(feet ?? 0) * 12 + Number(inches ?? 0) + fraction;
  return new Unit(sign === '-' ? -size : size, 'in');
}

/**
 * The time of the system clock in seconds, to measure how long a calculation takes: subtract two
 * readings. The clock counts from an arbitrary start and never goes back.
 *
 * @example
 * ```ts
 * const start = systemTime();
 * // ... work ...
 * const seconds = systemTime() - start;
 * ```
 */
export function systemTime(): number {
  return performance.now() / 1000;
}
