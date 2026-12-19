// PERF: keep these type guards DEFINED LOCALLY — do NOT consolidate them into a
// re-export shim from `@danielsimonjr/mathts-core`. They are called in hot numerical
// loops (e.g. the studentized-range / Tukey Simpson integration), where V8 inlines
// local guards but will NOT inline them across a module boundary. A cross-module
// re-export measured ~40% slower on that path (tipped gap-tukey past its timeout).
// Cold utilities (number/object) live in core/internal; hot-path guards stay here.
// Enforced by `tests/shared/is-guards-local.test.ts`.
//
import { factoryIsBigNumber } from '@danielsimonjr/mathts-core/factory-substrate';
import type { Complex, Matrix } from '@danielsimonjr/mathts-core/internal';
/** Return true if `x` is a primitive number. */
export function isNumber(x: unknown): x is number {
  return typeof x === 'number';
}
/** Return true if `x` is an object whose prototype has `isComplex` set to true. */
export function isComplex(x: unknown): x is Complex {
  return !!(x && typeof x === 'object' && Object.getPrototypeOf(x).isComplex === true);
}
/** Return true if `x` is an object whose constructor prototype has `isMatrix` set to true. */
export function isStatisticsMatrix(x: unknown): x is Matrix {
  if (!x || typeof x !== 'object') return false;
  const obj = x as { constructor?: { prototype?: { isMatrix?: boolean } } };
  return obj.constructor?.prototype?.isMatrix === true;
}

/** Check whether every array element is a primitive number. */
export function isFlatNumberArray(arr: unknown[]): arr is number[] {
  for (let i = 0; i < arr.length; i++) {
    if (typeof arr[i] !== 'number') {
      return false;
    }
  }
  return true;
}

/** Check for an array of numeric rows. */
export function isNumberRows(value: unknown): value is number[][] {
  return (
    Array.isArray(value) &&
    value.every((row) => Array.isArray(row) && row.every((v) => typeof v === 'number'))
  );
}

/** Check whether every matrix entry is a primitive number. */
export function isPlainNumberMatrix(matrix: unknown[][]): boolean {
  for (let i = 0; i < matrix.length; i++) {
    const row = matrix[i];
    for (let j = 0; j < row.length; j++) {
      if (typeof row[j] !== 'number') {
        return false;
      }
    }
  }
  return true;
}

/** Accept any non-null object except arrays, including class instances. */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Accept a factory BigNumber or a primitive number. */
export function isNumOrBig(x: unknown): boolean {
  return factoryIsBigNumber(x) || isNumber(x);
}

export { isStatisticsMatrix as isMatrix };
