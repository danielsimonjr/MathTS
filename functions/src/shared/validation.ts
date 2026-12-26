/**
 * Shared runtime scalar validation guards reused across `functions/src/` layers.
 *
 * @packageDocumentation
 */

/**
 * Validate that `value` is a primitive number.
 *
 * @param fn - Caller function name for error messages.
 * @param name - Parameter name for error messages.
 * @param value - Value to validate.
 * @returns The validated number.
 * @throws TypeError if `value` is not a number.
 */
export function assertNumber(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number (got ${typeof value})`);
  }
  return value;
}

/**
 * Validate that `value` is a finite primitive number.
 *
 * @param fn - Caller function name for error messages.
 * @param name - Parameter name for error messages.
 * @param value - Value to validate.
 * @returns The validated finite number.
 * @throws TypeError if `value` is not a number.
 * @throws RangeError if `value` is `NaN` or `±Infinity`.
 */
export function assertFiniteNumber(fn: string, name: string, value: unknown): number {
  const num = assertNumber(fn, name, value);
  if (!Number.isFinite(num)) {
    throw new RangeError(`${fn}: ${name} must be a finite number (got ${String(num)})`);
  }
  return num;
}

/**
 * Validate that `value` is a finite integer `>= minVal` (default `1`).
 *
 * @param fn - Caller function name for error messages.
 * @param name - Parameter name for error messages.
 * @param value - Value to validate.
 * @param minVal - Inclusive minimum integer bound (default `1`).
 * @returns The validated integer.
 * @throws TypeError if `value` is not a number.
 * @throws RangeError if `value` is not an integer or is `< minVal`.
 */
export function assertPositiveInt(fn: string, name: string, value: unknown, minVal = 1): number {
  const num = assertFiniteNumber(fn, name, value);
  if (!Number.isInteger(num) || num < minVal) {
    throw new RangeError(`${fn}: ${name} must be an integer >= ${minVal} (got ${num})`);
  }
  return num;
}

export { shapeSize } from '@danielsimonjr/mathts-signal/internal';
