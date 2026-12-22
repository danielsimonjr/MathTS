/**
 * Pure option-parsing helper for {@link cholesky}, kept free of `DenseMatrix`
 * imports so `@danielsimonjr/mathts-matrix/internal` can validate options
 * without bundling a duplicate `DenseMatrix` class.
 *
 * @packageDocumentation
 */

/**
 * Options for {@link cholesky}.
 */
export interface CholeskyOptions {
  /** When `true`, return upper-triangular factor `U` with `Uᵀ · U = A` (default `false`). */
  upper?: boolean;
  /** When `false`, equivalent to `upper: true` (default `true`). */
  lower?: boolean;
  /** When `true` (default), reject `NaN` or `±Infinity` entries with a `RangeError`. */
  checkFinite?: boolean;
}

/**
 * Option argument accepted by {@link cholesky}: an options object or `'upper' | 'lower'`.
 */
export type CholeskyModeOption = CholeskyOptions | 'upper' | 'lower';

const VALID_CHOLESKY_KEYS = new Set(['upper', 'lower', 'checkFinite']);

/** Parse and strictly validate the optional second argument of `cholesky`. */
export function parseCholeskyOptions(
  fnName: string,
  options?: CholeskyModeOption
): { upper: boolean; checkFinite: boolean } {
  if (options === undefined) return { upper: false, checkFinite: true };
  if (typeof options === 'string') {
    if (options === 'upper') return { upper: true, checkFinite: true };
    if (options === 'lower') return { upper: false, checkFinite: true };
    throw new TypeError(`${fnName}: triangle option must be 'upper' or 'lower' (got "${options}")`);
  }
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError(
      `${fnName}: options must be an object or 'upper' | 'lower' (got ${typeof options})`
    );
  }
  for (const key of Object.keys(options)) {
    if (!VALID_CHOLESKY_KEYS.has(key)) {
      throw new TypeError(`${fnName}: unknown option "${key}"`);
    }
  }
  if (options.upper !== undefined && typeof options.upper !== 'boolean') {
    throw new TypeError(`${fnName}: option "upper" must be a boolean`);
  }
  if (options.lower !== undefined && typeof options.lower !== 'boolean') {
    throw new TypeError(`${fnName}: option "lower" must be a boolean`);
  }
  if (options.checkFinite !== undefined && typeof options.checkFinite !== 'boolean') {
    throw new TypeError(`${fnName}: option "checkFinite" must be a boolean`);
  }
  if (
    options.upper !== undefined &&
    options.lower !== undefined &&
    options.upper === options.lower
  ) {
    throw new TypeError(
      `${fnName}: conflicting options upper=${options.upper} and lower=${options.lower}`
    );
  }
  const upper = options.upper ?? (options.lower !== undefined ? !options.lower : false);
  const checkFinite = options.checkFinite ?? true;
  return { upper, checkFinite };
}
