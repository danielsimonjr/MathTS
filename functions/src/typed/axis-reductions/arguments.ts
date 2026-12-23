/** Argument handling that the axis reductions share: `(data, axis?, options?)`. */
import { isPlainOptionsRecord } from '../array-ops/helpers.js';

/** An axis argument: one axis, several, or `null` for all of them. */
export type AxisArgument = number | readonly number[] | null;

/**
 * Read the `(axis, options)` tail of a call. Either argument may be missing, and an options
 * object may take the place of the axis.
 *
 * @param keys - The option names that the function accepts besides `axis`.
 * @returns The options, with the positional axis stored under `axis`.
 * @throws TypeError for an unknown option, an axis given twice, or options that are no object.
 */
export function axisArguments<T extends { axis?: AxisArgument }>(
  fn: string,
  axisOrOptions: AxisArgument | T | undefined,
  options: T | undefined,
  keys: readonly string[]
): T {
  const byOptions = isPlainOptionsRecord(axisOrOptions);
  if (byOptions && options !== undefined) {
    throw new TypeError(`${fn}: options object cannot be supplied twice`);
  }
  const opts = byOptions ? axisOrOptions : options;
  if (opts !== undefined && !isPlainOptionsRecord(opts)) {
    throw new TypeError(`${fn}: options must be a plain object`);
  }
  for (const key of Object.keys(opts ?? {})) {
    if (key !== 'axis' && !keys.includes(key)) {
      throw new TypeError(`${fn}: unknown option "${key}"`);
    }
  }
  const result = { ...opts } as T;
  if (!byOptions && axisOrOptions !== undefined) {
    if (result.axis !== undefined) {
      throw new TypeError(`${fn}: axis specified both positionally and in options`);
    }
    result.axis = axisOrOptions as AxisArgument;
  }
  return result;
}
