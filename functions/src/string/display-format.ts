/**
 * The display forms of `format` that mathjs does not have: a complex number in polar form or with
 * `j`, and a fraction as a mixed number.
 *
 * @packageDocumentation
 */

import { Fraction } from '@danielsimonjr/mathts-core';
import { isUnitValue } from '@danielsimonjr/mathts-matrix/internal';
import { isComplex, isMatrix } from '../shared/is.js';
import { formatWithOptions } from './print-format.js';

/** The options of `format` for complex numbers and fractions, next to those of numbers. */
export interface DisplayFormatOptions {
  /** `'polar'` writes `r∠φ`, which the worksheet syntax reads back. Default `'rectangular'`. */
  complex?: 'rectangular' | 'polar';
  /** The letter of the imaginary unit. Default `'i'`. */
  imaginaryUnit?: 'i' | 'j';
  /** The unit of the angle in polar form. Default `'rad'`; `'deg'` writes `5∠30 deg`. */
  angle?: 'rad' | 'deg';
  /** `'mixed'` writes `2 1/3` for 7/3, also for a number, which becomes the nearest fraction. */
  fraction?: 'ratio' | 'decimal' | 'mixed';
}

const CHOICES: Readonly<Record<string, readonly string[]>> = {
  complex: ['rectangular', 'polar'],
  imaginaryUnit: ['i', 'j'],
  angle: ['rad', 'deg'],
};

/** True when `options` asks for a form that only this module writes. */
export function hasDisplayOptions(options: unknown): options is DisplayFormatOptions {
  if (typeof options !== 'object' || options === null) return false;
  const given = options as Record<string, unknown>;
  return (
    given.fraction === 'mixed' || Object.keys(CHOICES).some((name) => given[name] !== undefined)
  );
}

/** A fraction as a whole number and a proper fraction: `-2 1/3`. */
function mixedText(value: Fraction): string {
  const { numerator, denominator } = value;
  const size = numerator < 0n ? -numerator : numerator;
  const [whole, rest] = [size / denominator, size % denominator];
  const sign = numerator < 0n ? '-' : '';
  if (rest === 0n) return `${sign}${whole}`;
  return `${sign}${whole === 0n ? '' : `${whole} `}${rest}/${denominator}`;
}

/** The simplest fraction that rounds to `x`, by the continued fraction of `x`. */
function nearestFraction(x: number): Fraction {
  let [n0, d0, n1, d1] = [0n, 1n, 1n, 0n];
  let rest = Math.abs(x);
  // 64 terms are more than the continued fraction of any double needs.
  for (let i = 0; i < 64; i++) {
    const term = BigInt(Math.floor(rest));
    [n0, d0, n1, d1] = [n1, d1, term * n1 + n0, term * d1 + d0];
    if (Math.abs(Number(n1) / Number(d1) - Math.abs(x)) <= Number.EPSILON * Math.abs(x)) break;
    rest = 1 / (rest - Math.floor(rest));
    if (!Number.isFinite(rest)) break;
  }
  return new Fraction(x < 0 ? -n1 : n1, d1);
}

/**
 * Format a value with the {@link DisplayFormatOptions}. The other options, such as `precision`,
 * apply to each number in it.
 */
export function formatDisplay(value: unknown, options: DisplayFormatOptions): string {
  for (const [name, allowed] of Object.entries(CHOICES)) {
    const given = (options as Record<string, unknown>)[name];
    if (given !== undefined && !allowed.includes(given as string)) {
      throw new RangeError(`format: ${name} must be ${allowed.map((x) => `"${x}"`).join(' or ')}`);
    }
  }
  const { complex, imaginaryUnit = 'i', angle = 'rad', fraction, ...numbers } = options;
  const plain = fraction === 'decimal' ? { ...numbers, fraction } : numbers;
  const text = (x: unknown): string => formatWithOptions(x, plain);

  const write = (x: unknown): string => {
    if (Array.isArray(x)) return `[${x.map(write).join(', ')}]`;
    if (isMatrix(x)) return write(x.valueOf());
    if (isUnitValue(x)) {
      if (!isComplex(x.value)) return text(x);
      const unit = x.formatUnits();
      const shown = write(x.toNumeric(unit));
      return `${complex === 'polar' ? shown : `(${shown})`} ${unit}`;
    }
    if (isComplex(x)) {
      if (complex === 'polar') {
        const phi = Math.atan2(x.im, x.re);
        const shown = angle === 'deg' ? `${text((phi * 180) / Math.PI)} deg` : text(phi);
        return `${text(Math.hypot(x.re, x.im))}∠${shown}`;
      }
      return text(x).replace(/i$/, imaginaryUnit);
    }
    if (fraction === 'mixed') {
      if (x instanceof Fraction) return mixedText(x);
      if (typeof x === 'number' && Number.isFinite(x)) return mixedText(nearestFraction(x));
    }
    return text(x);
  };
  return write(value);
}
