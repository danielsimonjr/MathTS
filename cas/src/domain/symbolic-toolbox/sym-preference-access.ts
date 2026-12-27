/**
 * `sympref`: read and change the preferences of the symbolic functions.
 *
 * @packageDocumentation
 */

import {
  defaultSymPreferences,
  symPreferences,
  type SymPreferences,
} from '../symbolic-core/sym-preferences.js';

/** The names that {@link sympref} knows. */
export type SymPreferenceName = keyof SymPreferences;

const STYLES = ['default', 'ascend', 'descend'];

function checkName(name: unknown): asserts name is SymPreferenceName {
  if (typeof name !== 'string' || !Object.hasOwn(defaultSymPreferences, name)) {
    throw new RangeError(
      `sympref: unknown preference ${String(name)}; use ${Object.keys(defaultSymPreferences).join(', ')}`
    );
  }
}

/** Check the value of a preference and return it. */
function readValue(name: SymPreferenceName, value: unknown): SymPreferences[SymPreferenceName] {
  if (value === 'default') return defaultSymPreferences[name];
  switch (name) {
    case 'FourierParameters': {
      const pair = value as readonly number[];
      if (!Array.isArray(value) || pair.length !== 2 || !pair.every(Number.isFinite)) {
        throw new TypeError('sympref: FourierParameters must be two finite numbers [c, s]');
      }
      if (pair.includes(0)) throw new RangeError('sympref: FourierParameters must not be 0');
      return [pair[0], pair[1]];
    }
    case 'HeavisideAtOrigin':
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new TypeError('sympref: HeavisideAtOrigin must be a finite number');
      }
      return value;
    case 'FloatingPointOutput':
      if (typeof value !== 'boolean') {
        throw new TypeError('sympref: FloatingPointOutput must be a boolean');
      }
      return value;
    case 'PolynomialDisplayStyle':
      if (typeof value !== 'string' || !STYLES.includes(value)) {
        throw new RangeError(`sympref: PolynomialDisplayStyle must be ${STYLES.join(', ')}`);
      }
      return value as SymPreferences['PolynomialDisplayStyle'];
  }
}

/**
 * Read or change the preferences of the symbolic functions (MATLAB `sympref`). A change holds for the
 * process.
 *
 * - `FourierParameters` `[c, s]` sets the convention of `symbolicFourier` and `ifourier`.
 * - `HeavisideAtOrigin` is the value of `heaviside(0)` in symbolic transforms, sums and recurrences.
 *   The numeric `heaviside` does not change.
 * - `FloatingPointOutput` and `PolynomialDisplayStyle` change the text of `SymExpr.toString()`, not
 *   its `expr`.
 *
 * The other preferences of MATLAB format the Live Editor and have no counterpart: their names give a
 * RangeError.
 *
 * @param name - The preference, `'default'` to reset all, or a record of new values
 * @param value - The new value, or `'default'`
 * @returns The value in use for a call that reads, and the old value or values for a change
 *
 * @example
 * const old = sympref('HeavisideAtOrigin', 1) // => 0.5
 * sympref('HeavisideAtOrigin', old)
 * sympref('default')                          // resets every preference
 */
export function sympref(): SymPreferences;
export function sympref(name: 'default'): SymPreferences;
export function sympref<K extends SymPreferenceName>(name: K): SymPreferences[K];
export function sympref<K extends SymPreferenceName>(
  name: K,
  value: SymPreferences[K] | 'default'
): SymPreferences[K];
export function sympref(values: Partial<SymPreferences>): SymPreferences;
export function sympref(
  name?: SymPreferenceName | 'default' | Partial<SymPreferences>,
  value?: unknown
): SymPreferences | SymPreferences[SymPreferenceName] {
  const all = { ...symPreferences };
  if (name === undefined) return all;
  if (name === 'default') {
    Object.assign(symPreferences, defaultSymPreferences);
    return all;
  }
  if (typeof name === 'object' && name !== null) {
    // Check every entry before the first change.
    const next = Object.entries(name).map(([key, v]) => {
      checkName(key);
      return [key, readValue(key, v)] as const;
    });
    Object.assign(symPreferences, Object.fromEntries(next));
    return all;
  }
  checkName(name);
  if (value !== undefined) Object.assign(symPreferences, { [name]: readValue(name, value) });
  return all[name];
}
