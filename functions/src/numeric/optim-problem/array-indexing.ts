/**
 * Sizes, index names and nested arrays of the problem-based optimization API. Arrays are stored
 * flat in row-major order, and every index is zero-based.
 *
 * @packageDocumentation
 */
import { elementCount } from '../../typed/polynomial/orthogonal-series/split-array.js';

export { elementCount };

/** A scalar, a list, or lists in lists, as values of a variable or an expression. */
export type NestedNumbers = number | readonly NestedNumbers[];

/** One index: a position, a name, a list of either, or `':'` for the whole dimension. */
export type ArrayIndex = number | string | readonly (number | string)[];

/** Length of a dimension, or the names of its indices. */
export type DimensionInput = number | readonly string[];

/** Size and index names of an array. */
export interface ArrayShape {
  /** Length of each dimension; empty for a scalar. */
  readonly size: readonly number[];
  /** Names of the indices of each dimension; an empty list when there are none. */
  readonly indexNames: readonly (readonly string[])[];
}

/** Shape of a scalar. */
export const SCALAR_SHAPE: ArrayShape = { size: [], indexNames: [] };

/** Shape without index names. */
export const plainShape = (size: readonly number[]): ArrayShape => ({
  size,
  indexNames: size.map(() => []),
});

/** Whether two sizes are equal. */
export const sameSize = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((v, i) => v === b[i]);

/** Read dimension arguments. */
export function readShape(fn: string, dims: readonly DimensionInput[]): ArrayShape {
  const size: number[] = [];
  const indexNames: string[][] = [];
  for (const d of dims) {
    if (typeof d === 'number') {
      if (!Number.isInteger(d) || d < 1) {
        throw new RangeError(`${fn}: a dimension must be a positive integer, got ${d}`);
      }
      size.push(d);
      indexNames.push([]);
    } else if (Array.isArray(d) && d.length > 0 && d.every((s) => typeof s === 'string')) {
      if (new Set(d).size !== d.length) throw new RangeError(`${fn}: index names must differ`);
      if (d.includes(':')) throw new RangeError(`${fn}: ':' is not an index name`);
      size.push(d.length);
      indexNames.push(d.slice());
    } else throw new TypeError(`${fn}: a dimension must be a length or a list of index names`);
  }
  return { size, indexNames };
}

/** Positions of one index along one dimension; `single` when the dimension disappears. */
export function resolveNamedIndex(
  fn: string,
  shape: ArrayShape,
  dim: number,
  index: ArrayIndex
): { at: number[]; single: boolean } {
  const length = shape.size[dim];
  const names = shape.indexNames[dim];
  if (index === ':' && !names.includes(':')) {
    return { at: Array.from({ length }, (_, i) => i), single: false };
  }
  const one = (v: unknown): number => {
    if (typeof v === 'string') {
      const k = names.indexOf(v);
      if (k < 0) throw new RangeError(`${fn}: no index is named "${v}"`);
      return k;
    }
    if (typeof v !== 'number' || !Number.isInteger(v)) {
      throw new TypeError(`${fn}: an index must be an integer or a name`);
    }
    if (v < 0 || v >= length) throw new RangeError(`${fn}: index ${v} is not in 0..${length - 1}`);
    return v;
  };
  return Array.isArray(index)
    ? { at: index.map(one), single: false }
    : { at: [one(index)], single: true };
}

/** Flat positions and shape of a selection. */
export function selectIndices(
  fn: string,
  shape: ArrayShape,
  indices: readonly ArrayIndex[]
): { positions: number[]; shape: ArrayShape } {
  if (indices.length !== shape.size.length) {
    throw new RangeError(`${fn}: expected ${shape.size.length} indices, got ${indices.length}`);
  }
  let positions = [0];
  const size: number[] = [];
  const indexNames: string[][] = [];
  indices.forEach((index, d) => {
    const { at, single } = resolveNamedIndex(fn, shape, d, index);
    positions = positions.flatMap((p) => at.map((k) => p * shape.size[d] + k));
    if (!single) {
      size.push(at.length);
      const names = shape.indexNames[d];
      indexNames.push(names.length > 0 ? at.map((k) => names[k]) : []);
    }
  });
  return { positions, shape: { size, indexNames } };
}

/** Flatten nested arrays and read their size. */
export function readNestedNumbers(
  fn: string,
  input: unknown,
  label: string
): { size: number[]; values: number[] } {
  const values: number[] = [];
  const size: number[] = [];
  const visit = (v: unknown, depth: number): void => {
    if (typeof v === 'number') {
      if (depth !== size.length) throw new RangeError(`${fn}: ${label} is not rectangular`);
      values.push(v);
      return;
    }
    const row = ArrayBuffer.isView(v) && 'length' in v ? Array.from(v as Float64Array) : v;
    if (!Array.isArray(row)) throw new TypeError(`${fn}: ${label} must hold numbers`);
    if (values.length === 0 && depth === size.length) size.push(row.length);
    if (depth >= size.length || row.length !== size[depth]) {
      throw new RangeError(`${fn}: ${label} is not rectangular`);
    }
    for (const e of row) visit(e, depth + 1);
  };
  visit(input, 0);
  return { size, values };
}

/** Nested arrays of a size from flat values. */
export function nestValues<T>(size: readonly number[], values: readonly T[]): Nested<T> {
  if (size.length === 0) return values[0];
  const step = values.length / size[0];
  return Array.from({ length: size[0] }, (_, i) =>
    nestValues(size.slice(1), values.slice(i * step, (i + 1) * step))
  );
}

/** A value or nested arrays of it. */
export type Nested<T> = T | Nested<T>[];

/** Label of one element, such as `x[1, "a"]`. */
export function elementLabel(name: string, shape: ArrayShape, flat: number): string {
  if (shape.size.length === 0) return name;
  const at: string[] = [];
  let rest = flat;
  for (let d = shape.size.length - 1; d >= 0; d--) {
    const k = rest % shape.size[d];
    rest = (rest - k) / shape.size[d];
    const names = shape.indexNames[d];
    at.unshift(names.length > 0 ? JSON.stringify(names[k]) : String(k));
  }
  return `${name}[${at.join(', ')}]`;
}
