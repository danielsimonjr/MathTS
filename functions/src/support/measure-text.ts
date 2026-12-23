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

function isFeetSpace(ch: string): boolean {
  return /\s/.test(ch);
}

function isFeetDigit(text: string, i: number): boolean {
  const c = text.charCodeAt(i);
  return c >= 48 && c <= 57;
}

function skipFeetSpace(text: string, i: number): number {
  while (i < text.length && isFeetSpace(text[i]!)) i++;
  return i;
}

/** `\d+(?:\.\d+)?` at `i`, or null. */
function readFeetNumber(text: string, i: number): { text: string; next: number } | null {
  if (!isFeetDigit(text, i)) return null;
  let j = i + 1;
  while (j < text.length && isFeetDigit(text, j)) j++;
  if (text.charCodeAt(j) === 46 && isFeetDigit(text, j + 1)) {
    j += 2;
    while (j < text.length && isFeetDigit(text, j)) j++;
  }
  return { text: text.slice(i, j), next: j };
}

function readFeetInt(text: string, i: number): { text: string; next: number } | null {
  if (!isFeetDigit(text, i)) return null;
  let j = i + 1;
  while (j < text.length && isFeetDigit(text, j)) j++;
  return { text: text.slice(i, j), next: j };
}

function feetMarkAt(text: string, i: number): boolean {
  return text[i] === "'" || text[i] === '\u2032';
}

function inchMarkEnd(text: string, i: number): number {
  if (text[i] === '"' || text[i] === '\u2033') return i + 1;
  if (text[i] === "'" && text[i + 1] === "'") return i + 2;
  return -1;
}

interface FeetParts {
  readonly sign: string;
  readonly feet: string | undefined;
  readonly inches: string | undefined;
  readonly top: string | undefined;
  readonly bottom: string | undefined;
}

/** Optional inch group: inches, a fraction, and a closing inch mark, through the end of the text. */
function matchInchGroup(
  text: string,
  i: number
): { inches: string | undefined; top: string | undefined; bottom: string | undefined } | null {
  const start = i;
  let inches: string | undefined;
  const inchNum = readFeetNumber(text, i);
  if (inchNum !== null) {
    const look = skipFeetSpace(text, inchNum.next);
    // The previous pattern refused inches when a slash follows, so `1/2"` stays a fraction.
    if (text[look] !== '/') {
      inches = inchNum.text;
      i = inchNum.next;
    }
  }

  const finish = (
    from: number,
    inchesText: string | undefined
  ): { inches: string | undefined; top: string | undefined; bottom: string | undefined } | null => {
    let p = from;
    let top: string | undefined;
    let bottom: string | undefined;
    const beforeFrac = p;
    let q = skipFeetSpace(text, p);
    if (text[q] === '-') q++;
    q = skipFeetSpace(text, q);
    const num = readFeetInt(text, q);
    if (num !== null && text[num.next] === '/') {
      const den = readFeetInt(text, num.next + 1);
      if (den !== null) {
        top = num.text;
        bottom = den.text;
        p = den.next;
      } else {
        p = beforeFrac;
      }
    } else {
      p = beforeFrac;
    }
    p = skipFeetSpace(text, p);
    const afterMark = inchMarkEnd(text, p);
    if (afterMark < 0) return null;
    p = skipFeetSpace(text, afterMark);
    if (p !== text.length) return null;
    return { inches: inchesText, top, bottom };
  };

  if (inches !== undefined) {
    const withInches = finish(i, inches);
    if (withInches !== null) return withInches;
  }
  return finish(start, undefined);
}

/**
 * Read a feet-inches length in linear time. The optional groups follow the previous pattern:
 * feet are tried first, then dropped when the rest of the text does not match.
 */
function matchFeetInches(text: string): FeetParts | null {
  let i = skipFeetSpace(text, 0);
  let sign = '';
  if (text[i] === '+' || text[i] === '-') {
    sign = text[i]!;
    i++;
  }
  i = skipFeetSpace(text, i);
  const afterSign = i;

  let feet: string | undefined;
  let afterFeet = i;
  const feetNum = readFeetNumber(text, i);
  if (feetNum !== null) {
    const mark = skipFeetSpace(text, feetNum.next);
    if (feetMarkAt(text, mark)) {
      feet = feetNum.text;
      afterFeet = mark + 1;
    }
  }

  const finish = (feetText: string | undefined, from: number): FeetParts | null => {
    let p = skipFeetSpace(text, from);
    if (text[p] === '-') p++;
    p = skipFeetSpace(text, p);
    const inch = matchInchGroup(text, p);
    if (inch !== null) {
      return { sign, feet: feetText, inches: inch.inches, top: inch.top, bottom: inch.bottom };
    }
    p = skipFeetSpace(text, p);
    if (p === text.length) {
      return { sign, feet: feetText, inches: undefined, top: undefined, bottom: undefined };
    }
    return null;
  };

  if (feet !== undefined) {
    const withFeet = finish(feet, afterFeet);
    if (withFeet !== null) return withFeet;
  }
  return finish(undefined, afterSign);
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
  const match = matchFeetInches(text);
  const sign = match?.sign;
  const feet = match?.feet;
  const inches = match?.inches;
  const top = match?.top;
  const bottom = match?.bottom;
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
