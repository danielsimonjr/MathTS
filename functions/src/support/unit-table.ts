/**
 * Tables whose columns each have a unit (Mathcad tables).
 *
 * @packageDocumentation
 */

import { Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import { isUnitValue } from '@danielsimonjr/mathts-matrix/internal';
import { isMatrix } from '../shared/is.js';

/** One column to put in a table. */
export interface UnitTableColumnSpec {
  /** The unit of the column, such as `"m/s"`. Without it the column has plain values. */
  unit?: string;
  /** Numbers in that unit, or quantities, which are converted to it. */
  values: unknown;
}

/**
 * A table of plain data: `columns.v` is the list of quantities of the column `v`, and `rows` holds
 * the bare numbers.
 */
export interface UnitTable {
  /** The column names, in order. */
  names: string[];
  /** The unit of each column; `''` for a column without one. */
  units: string[];
  /** The values of each column, as quantities when it has a unit. */
  columns: Record<string, unknown[]>;
  /** The values row by row, as numbers in the unit of their column. */
  rows: unknown[][];
}

/**
 * Build a table in which each column has its own unit.
 *
 * @param columns - The columns by name: `{ unit, values }`, or only the values. A column of
 *   quantities without `unit` takes the unit of its first value
 * @returns The table
 * @throws RangeError when the columns have different lengths
 * @throws Error when a quantity does not fit the unit of its column
 *
 * @example
 * ```ts
 * const table = unitTable({ t: { unit: 's', values: [1, 2] }, d: { unit: 'm', values: [3, 8] } });
 * table.columns.d[1].toString(); // 8 m
 * table.rows; // [[1, 3], [2, 8]]
 * ```
 */
export function unitTable(
  columns: Readonly<Record<string, UnitTableColumnSpec | readonly unknown[]>>
): UnitTable {
  if (columns === null || typeof columns !== 'object' || Array.isArray(columns)) {
    throw new TypeError('unitTable: expected an object with one entry per column');
  }
  const table: UnitTable = { names: [], units: [], columns: {}, rows: [] };
  const plain: unknown[][] = [];
  for (const [name, spec] of Object.entries(columns)) {
    const given = isSpec(spec) ? spec : { values: spec };
    const values = listOf(name, given.values);
    const first = values[0];
    const unit = given.unit ?? (isUnitValue(first) ? first.formatUnits() : '');
    if (typeof unit !== 'string') {
      throw new TypeError(`unitTable: the unit of ${name} must be a text`);
    }
    const quantities = values.map((value) => quantity(name, value, unit));
    if (quantities.length !== (plain[0]?.length ?? quantities.length)) {
      throw new RangeError(
        `unitTable: ${name} has ${quantities.length} values and ${table.names[0]} has ${plain[0]?.length}`
      );
    }
    table.names.push(name);
    table.units.push(unit);
    Object.defineProperty(table.columns, name, {
      value: quantities,
      enumerable: true,
      configurable: true,
      writable: true,
    });
    plain.push(
      unit === ''
        ? quantities
        : quantities.map((value) => (value as UnitInstance).toNumeric(unit) as unknown)
    );
  }
  table.rows = (plain[0] ?? []).map((_, i) => plain.map((column) => column[i]));
  return table;
}

function isSpec(spec: unknown): spec is UnitTableColumnSpec {
  return typeof spec === 'object' && spec !== null && !Array.isArray(spec) && 'values' in spec;
}

/** The values of a column: a list, a vector, or a matrix with one row or one column. */
function listOf(name: string, values: unknown): unknown[] {
  const list: unknown = isMatrix(values) ? values.valueOf() : values;
  const flat: unknown = Array.isArray(list) && list.length === 1 ? list.flat() : list;
  const column: unknown =
    Array.isArray(flat) && flat.every((row) => Array.isArray(row) && row.length === 1)
      ? flat.flat()
      : flat;
  if (!Array.isArray(column) || column.some(Array.isArray)) {
    throw new TypeError(`unitTable: the values of ${name} must be a list`);
  }
  return column;
}

function quantity(name: string, value: unknown, unit: string): unknown {
  if (isUnitValue(value)) {
    if (unit === '') throw new TypeError(`unitTable: ${name} mixes quantities and plain values`);
    return value.to(unit);
  }
  if (unit === '') return value;
  if (typeof value !== 'number') {
    throw new TypeError(`unitTable: ${name} has a unit, so its values must be numbers`);
  }
  return new Unit(value, unit);
}

/**
 * Write a table as text: a line of names, a line of units and one line per row, in columns.
 *
 * @param table - A table of {@link unitTable}
 */
export function formatUnitTable(table: UnitTable): string {
  if (!Array.isArray(table?.names) || !Array.isArray(table.units) || !Array.isArray(table.rows)) {
    throw new TypeError('formatUnitTable: expected a table of unitTable');
  }
  const lines = [
    table.names,
    table.units.map((unit) => (unit === '' ? '' : `(${unit})`)),
    ...table.rows.map((row) => row.map(String)),
  ];
  const widths = table.names.map((_, i) =>
    Math.max(...lines.map((line) => (line[i] ?? '').length))
  );
  return lines
    .map((line) => line.map((cell, i) => cell.padStart(widths[i] ?? 0)).join('  '))
    .map((line) => `${line}\n`)
    .join('');
}
