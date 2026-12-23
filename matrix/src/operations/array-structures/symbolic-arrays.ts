/**
 * Symbolic vectors, matrices and constant arrays (#1704): Wolfram `Vectors`, `Matrices`,
 * `VectorSymbol`, `MatrixSymbol`, `SymbolicZerosArray`, `SymbolicOnesArray`,
 * `SymbolicIdentityArray`, `SymbolicDeltaProductArray` and `Indexed`.
 *
 * The results are nodes of the symbolic array algebra, so `ArrayExpand`, `ArraySimplify` and
 * `ComponentExpand` accept them. Axes and indices start at 0.
 *
 * @packageDocumentation
 */

import type { Complex } from '@danielsimonjr/mathts-core';
import {
  Arrays,
  ArraySymbol,
  type ArrayDeltaExpr,
  type ArrayDomainName,
  type ArrayDomainSpec,
  type ArraySymbolExpr,
  type ArraySymmetryName,
  type ArrayZeroExpr,
  type SymbolicArrayExpr,
} from '../batched-page/array-symbolic.js';
import { readNdComplex, type PageArrayInput } from '../batched-page/tensor-bridge.js';
import { requireNonNegInt } from '../special-matrices/matrix-input.js';

/** Dimensions of a matrix: `[rows, columns]`, or one number for a square matrix. */
export type ArrayMatrixDimensions = number | readonly [number, number];

function matrixDimensions(fn: string, dims: ArrayMatrixDimensions): [number, number] {
  const pair = typeof dims === 'number' ? [dims, dims] : dims;
  if (!Array.isArray(pair) || pair.length !== 2) {
    throw new TypeError(`${fn}: the dimensions must be a number or a pair of numbers`);
  }
  return [requireNonNegInt(fn, 'rows', pair[0]), requireNonNegInt(fn, 'columns', pair[1])];
}

function arrayDimensions(fn: string, dims: readonly number[]): number[] {
  if (!Array.isArray(dims)) throw new TypeError(`${fn}: the dimensions must be an array`);
  return dims.map((d, i) => requireNonNegInt(fn, `dimension ${i}`, d));
}

/**
 * The domain of the vectors with `d` components (Wolfram `Vectors[d, dom]`).
 *
 * @param d - Number of components.
 * @param domain - Domain of the components. Default `'Reals'`.
 * @returns A domain object; its method `contains(x)` tests an array.
 * @throws RangeError when `d` is not a nonnegative integer.
 * @example
 * Vectors(2, 'Integers').contains([1, 2]) // true
 */
export function Vectors(d: number, domain: ArrayDomainName = 'Reals'): ArrayDomainSpec {
  return Arrays([requireNonNegInt('Vectors', 'd', d)], domain);
}

/**
 * The domain of the matrices of a given size (Wolfram `Matrices[{m, n}, dom, sym]`).
 *
 * @param dims - `[m, n]`, or `n` for a square matrix.
 * @param domain - Domain of the entries. Default `'Reals'`.
 * @param symmetry - Symmetry of the matrix. Default `'None'`.
 * @returns A domain object; its method `contains(A)` tests an array.
 * @throws RangeError when a dimension is not a nonnegative integer.
 * @example
 * Matrices(2, 'Reals', 'Symmetric').contains([[1, 2], [2, 1]]) // true
 */
export function Matrices(
  dims: ArrayMatrixDimensions,
  domain: ArrayDomainName = 'Reals',
  symmetry: ArraySymmetryName = 'None'
): ArrayDomainSpec {
  return Arrays(matrixDimensions('Matrices', dims), domain, symmetry);
}

/**
 * A symbolic vector (Wolfram `VectorSymbol[name, d, dom]`).
 *
 * @param name - Name of the vector.
 * @param d - Number of components.
 * @param domain - Domain of the components. Default `'Reals'`.
 * @throws RangeError when `d` is not a nonnegative integer.
 */
export function VectorSymbol(
  name: string,
  d: number,
  domain: ArrayDomainName = 'Reals'
): ArraySymbolExpr {
  return ArraySymbol(name, [requireNonNegInt('VectorSymbol', 'd', d)], domain);
}

/**
 * A symbolic matrix (Wolfram `MatrixSymbol[name, {m, n}, dom, sym]`).
 *
 * @param name - Name of the matrix.
 * @param dims - `[m, n]`, or `n` for a square matrix.
 * @param domain - Domain of the entries. Default `'Reals'`.
 * @param symmetry - Symmetry of the matrix, which `ArraySimplify` uses. Default `'None'`.
 * @throws RangeError when a dimension is not a nonnegative integer.
 */
export function MatrixSymbol(
  name: string,
  dims: ArrayMatrixDimensions,
  domain: ArrayDomainName = 'Reals',
  symmetry: ArraySymmetryName = 'None'
): ArraySymbolExpr {
  return ArraySymbol(name, matrixDimensions('MatrixSymbol', dims), domain, symmetry);
}

/**
 * The array of zeros with the given dimensions, without storage for its entries (Wolfram
 * `SymbolicZerosArray`).
 *
 * @param dims - The dimensions.
 * @throws RangeError when a dimension is not a nonnegative integer.
 */
export function SymbolicZerosArray(dims: readonly number[]): ArrayZeroExpr {
  return { kind: 'ArrayZero', dims: arrayDimensions('SymbolicZerosArray', dims) };
}

/**
 * The array of ones with the given dimensions, without storage for its entries (Wolfram
 * `SymbolicOnesArray`).
 *
 * @param dims - The dimensions.
 * @throws RangeError when a dimension is not a nonnegative integer.
 */
export function SymbolicOnesArray(dims: readonly number[]): ArrayDeltaExpr {
  return { kind: 'ArrayDelta', dims: arrayDimensions('SymbolicOnesArray', dims), groups: [] };
}

/**
 * The identity array with the dimensions `{n1, …, nr, n1, …, nr}` (Wolfram
 * `SymbolicIdentityArray`): the entry is 1 when the first `r` indices equal the last `r`.
 *
 * @param dims - The first `r` dimensions.
 * @throws RangeError when a dimension is not a nonnegative integer.
 * @example
 * ComponentExpand(SymbolicIdentityArray([2])) // [[1, 0], [0, 1]]
 */
export function SymbolicIdentityArray(dims: readonly number[]): ArrayDeltaExpr {
  const half = arrayDimensions('SymbolicIdentityArray', dims);
  return {
    kind: 'ArrayDelta',
    dims: [...half, ...half],
    groups: half.map((_, i) => [i, i + half.length]),
  };
}

/**
 * A product of Kronecker deltas as an array (Wolfram `SymbolicDeltaProductArray`): the entry is 1
 * when the indices agree inside each group of axes, else 0.
 *
 * @param dims - The dimensions.
 * @param groups - Disjoint groups of axes, counted from 0. The axes of a group have one dimension.
 * @throws RangeError when an axis is out of bounds or in two groups, or dimensions differ.
 * @example
 * ComponentExpand(SymbolicDeltaProductArray([2, 2], [[0, 1]])) // [[1, 0], [0, 1]]
 */
export function SymbolicDeltaProductArray(
  dims: readonly number[],
  groups: readonly (readonly number[])[]
): ArrayDeltaExpr {
  const fn = 'SymbolicDeltaProductArray';
  const shape = arrayDimensions(fn, dims);
  if (!Array.isArray(groups) || groups.some((g) => !Array.isArray(g))) {
    throw new TypeError(`${fn}: groups must be an array of arrays of axes`);
  }
  const used = new Set<number>();
  for (const group of groups) {
    for (const axis of group) {
      requireNonNegInt(fn, 'axis', axis);
      if (axis >= shape.length) {
        throw new RangeError(`${fn}: axis ${axis} is out of bounds for rank ${shape.length}`);
      }
      if (used.has(axis)) throw new RangeError(`${fn}: axis ${axis} is in more than one group`);
      used.add(axis);
      if (shape[axis] !== shape[group[0]]) {
        throw new RangeError(`${fn}: the axes [${group.join(', ')}] must have one dimension`);
      }
    }
  }
  return {
    kind: 'ArrayDelta',
    dims: shape,
    groups: groups.filter((g) => g.length > 1).map((g) => [...g].sort((a, b) => a - b)),
  };
}

/** An index of {@link Indexed}: an integer from 0, or the name of a symbolic index. */
export type ArrayIndexName = number | string;

/** A component of a symbolic array, made by {@link Indexed}. */
export interface IndexedExpr {
  /** Discriminant tag `'Indexed'`. */
  readonly kind: 'Indexed';
  /** The array. */
  readonly array: SymbolicArrayExpr;
  /** One index for each leading axis. */
  readonly index: readonly ArrayIndexName[];
  /** The component as text, for example `x[0]`. */
  toString: () => string;
}

function isSymbolicArray(x: unknown): x is SymbolicArrayExpr {
  return (
    typeof x === 'object' &&
    x !== null &&
    'kind' in x &&
    typeof x.kind === 'string' &&
    x.kind.startsWith('Array')
  );
}

/**
 * A component of an array (Wolfram `Indexed[expr, {i, j, …}]`). A concrete array gives the entry. A
 * symbolic array gives the entry when it is known, else an object that represents it.
 *
 * @param array - A nested array, `DenseMatrix`, `Tensor`, or a symbolic array.
 * @param index - An index, or a list of indices. Integers start at 0; a string is a symbolic index.
 * @returns The entry: a number, a `Complex`, a sub-array for fewer indices than axes, or an
 *   {@link IndexedExpr}.
 * @throws RangeError when there are too many indices or an index is out of bounds.
 * @example
 * Indexed([[1, 2], [3, 4]], [1, 0]) // 3
 * String(Indexed(VectorSymbol('x', 3), 'i')) // 'x[i]'
 */
export function Indexed(
  array: PageArrayInput | SymbolicArrayExpr,
  index: ArrayIndexName | readonly ArrayIndexName[]
): number | Complex | IndexedExpr | unknown[] {
  const fn = 'Indexed';
  const at: readonly ArrayIndexName[] = Array.isArray(index)
    ? (index as readonly ArrayIndexName[])
    : [index as ArrayIndexName];
  const check = (dims: readonly number[]): number[] | null => {
    if (at.length > dims.length) {
      throw new RangeError(`${fn}: ${at.length} indices for an array of rank ${dims.length}`);
    }
    let concrete = true;
    at.forEach((i, axis) => {
      if (typeof i === 'string' && i !== '') {
        concrete = false;
      } else if (requireNonNegInt(fn, 'index', i) >= dims[axis]) {
        throw new RangeError(`${fn}: index ${i} is out of bounds for the dimension ${dims[axis]}`);
      }
    });
    return concrete ? (at as number[]) : null;
  };
  if (!isSymbolicArray(array)) return concreteEntry(fn, array, check);
  if (array.kind === 'ArrayLiteral') return concreteEntry(fn, array.value, check);
  if (array.kind === 'ArraySymbol' || array.kind === 'ArrayZero' || array.kind === 'ArrayDelta') {
    const known = check(array.dims);
    const full = at.length === array.dims.length;
    if (full && array.kind === 'ArrayZero') return 0;
    if (full && array.kind === 'ArrayDelta') {
      if (array.groups.length === 0) return 1;
      if (known !== null) {
        return array.groups.every((g) => g.every((axis) => known[axis] === known[g[0]])) ? 1 : 0;
      }
    }
    if (full && array.kind === 'ArraySymbol' && array.symmetry === 'Antisymmetric') {
      if (at.length === 2 && at[0] === at[1]) return 0;
    }
  }
  const label = array.kind === 'ArraySymbol' ? array.name : array.kind;
  return {
    kind: 'Indexed',
    array,
    index: [...at],
    toString: () => `${label}[${at.join(',')}]`,
  };
}

function concreteEntry(
  fn: string,
  array: unknown,
  check: (dims: readonly number[]) => number[] | null
): number | Complex | unknown[] {
  const { shape } = readNdComplex(fn, array);
  const at = check(shape);
  if (at === null) {
    throw new TypeError(`${fn}: a symbolic index needs a symbolic array`);
  }
  let node: unknown = Array.isArray(array)
    ? array
    : (array as { toArray: () => unknown }).toArray();
  for (const i of at) node = (node as unknown[])[i];
  return node as number | Complex | unknown[];
}
