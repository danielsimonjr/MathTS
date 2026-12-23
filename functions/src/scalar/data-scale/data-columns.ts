/**
 * Input checks of the data helpers.
 *
 * @packageDocumentation
 */

/** Checks for one or more finite `Float64Array` columns of `rows >= 1` rows. */
export function assertDataColumns(
  fnName: string,
  columns: readonly Float64Array[],
  rows: number,
  observed?: Float64Array
): void {
  const all = observed === undefined ? columns : [...columns, observed];
  if (!Array.isArray(columns) || !all.every((column) => column instanceof Float64Array)) {
    throw new TypeError(`${fnName}: data must be Float64Array columns`);
  }
  if (columns.length === 0 || rows === 0) {
    throw new RangeError(`${fnName}: needs at least one column and one row`);
  }
  for (const column of all) {
    if (column.length !== rows) {
      throw new RangeError(`${fnName}: a column has ${column.length} rows, expected ${rows}`);
    }
    if (!column.every(Number.isFinite)) {
      throw new RangeError(`${fnName}: data must be finite`);
    }
  }
}
