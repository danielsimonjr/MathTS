/**
 * Typed Set Functions
 *
 * Polymorphic set (multiset) operations using typed-function for runtime dispatch.
 * Array and Matrix values are flattened. Numeric matrix-package results use the first
 * matrix operand's storage, with a column for a flat result and two columns for pairs.
 * Boxed operands and results containing non-number entries use boxed dense storage.
 *
 * All operations follow the mathjs convention:
 *   - Multi-dimension arrays are flattened before the operation.
 *   - Set operations respect multiplicity (multiset semantics), matching
 *     the mathjs `setUnion`, `setIntersect`, etc. behaviour.
 *   - The comparison used for identity and order is `compareNatural` (exact),
 *     as in mathjs.
 *
 * @packageDocumentation
 */

import { mathTyped } from '@danielsimonjr/mathts-core';
import { isDenseMatrix, isSparseMatrix } from '@danielsimonjr/mathts-matrix';
import { isNumberMatrix } from './number-matrix.js';
import { matrixResult } from './vector-transform.js';
import { flatten as flattenArray } from '../utils/array.js';
import { denseOfSize } from '../factories/matrix-bridge.js';
import { compareNatural } from './relational.js';

// =============================================================================
// Internal helpers
// =============================================================================

/**
 * Convert a value that may be either a plain `Array` or a mathjs-style `Matrix`
 * (duck-typed: has a `.toArray()` method) into a flat JS array.
 */
function toFlatArray(a: unknown): unknown[] {
  if (Array.isArray(a)) return flattenArray(a);
  // Duck-typed Matrix: has a toArray() method
  if (
    typeof a === 'object' &&
    a !== null &&
    typeof (a as { toArray?: unknown }).toArray === 'function'
  ) {
    return flattenArray((a as { toArray: () => unknown[] }).toArray());
  }
  return [a];
}

/** Build a flat set or a table of Cartesian pairs using the first matrix operand. */
function setMatrixResult(result: unknown[], operand: unknown, tupleWidth?: number) {
  if (isDenseMatrix(operand) || isSparseMatrix(operand)) {
    const rows = tupleWidth === undefined ? result.map((value) => [value]) : result;
    // Box heterogeneous sets: Float64 storage would coerce strings, bigint and other scalars.
    if (isNumberMatrix(rows)) return matrixResult(operand, rows, [rows.length, tupleWidth ?? 1]);
  }
  const size =
    tupleWidth !== undefined && result.length ? [result.length, tupleWidth] : [result.length];
  return denseOfSize(result, size);
}

/** Use the same multiset operation for all Array and Matrix combinations. */
function binaryMatrixSet(
  name: string,
  calculate: (a: unknown, b: unknown) => unknown[],
  tupleWidth?: number,
  boxedOnly = false
) {
  const matrixResult = (a: unknown, b: unknown) =>
    setMatrixResult(calculate(a, b), boxedOnly ? undefined : Array.isArray(a) ? b : a, tupleWidth);
  return mathTyped(name, {
    'Array, Array': calculate,
    'Array, Matrix': matrixResult,
    'Matrix, Array | Matrix': matrixResult,
  });
}

/**
 * Natural comparison for set element identity and order: `compareNatural`, exact and without
 * tolerance, for every element type the functions accept (number, bigint, BigNumber, Fraction,
 * Complex, Unit, string, boolean, nested arrays and matrices, plain objects). Two elements are
 * the same element when it gives 0; elements of different types are different elements
 * (`1` and `1n`). It was a JSON text before #1878, which threw "Do not know how to serialize a
 * BigInt" on bigint elements and compared a Unit, a Fraction or a BigNumber by its spelling.
 */
function naturalCompare(a: unknown, b: unknown): number {
  // Two numbers: the order compareNatural gives (NaN last, two NaN equal), without dispatch.
  if (typeof a === 'number' && typeof b === 'number') {
    if (a === b) return 0;
    if (Number.isNaN(a)) return Number.isNaN(b) ? 0 : 1;
    if (Number.isNaN(b)) return -1;
    return a > b ? 1 : -1;
  }
  return compareNatural(a, b) as number;
}

/**
 * Identifier-aware element record (mirrors mathjs `identify` semantics).
 * Each element in a multiset gets a monotonic identifier so that
 * duplicates can be counted independently.
 */
interface Identified {
  value: unknown;
  identifier: number;
}

/**
 * Assign sequential identifiers to duplicate values so that multiplicity
 * can be tracked during intersection / difference.
 *
 * Input must already be sorted by `naturalCompare`.
 */
function identify(sorted: unknown[]): Identified[] {
  const result: Identified[] = [];
  let counter = 0;
  for (let i = 0; i < sorted.length; i++) {
    const v = sorted[i];
    counter = i > 0 && naturalCompare(v, sorted[i - 1]) === 0 ? counter + 1 : 0;
    result.push({ value: v, identifier: counter });
  }
  return result;
}

// =============================================================================
// setUnion — union of two multisets
// =============================================================================

/**
 * Create the union of two (multi)sets.
 * Multi-dimension arrays will be flattened before the operation.
 *
 * Union = symDifference ∪ intersection (elements from both sets, respecting multiplicity).
 *
 * @example
 * ```typescript
 * setUnion([1, 2, 3, 4], [3, 4, 5, 6])  // [1, 2, 3, 4, 5, 6]
 * setUnion([1, 2, 2], [2, 3])            // [1, 2, 2, 3]
 * ```
 */
export const setUnion = setUnionWithOrder(false);

/** Build the compatibility variant, which places the intersection last. */
export const compatSetUnion = setUnionWithOrder(true);

function setUnionWithOrder(compatibility: boolean) {
  return binaryMatrixSet(
    'setUnion',
    (a1, a2): unknown[] => {
      const b1 = toFlatArray(a1);
      const b2 = toFlatArray(a2);
      if (b1.length === 0) return b2;
      if (b2.length === 0) return b1;
      const left = _difference(b1, b2);
      const right = _difference(b2, b1);
      const intersection = _intersect(b1, b2);
      return compatibility
        ? [...left, ...right, ...intersection]
        : [...left, ...intersection, ...right];
    },
    undefined,
    compatibility
  );
}

// =============================================================================
// setIntersect — intersection of two multisets
// =============================================================================

/**
 * Create the intersection of two (multi)sets.
 * Multi-dimension arrays will be flattened before the operation.
 *
 * @example
 * ```typescript
 * setIntersect([1, 2, 3, 4], [3, 4, 5, 6])  // [3, 4]
 * setIntersect([1, 2, 2], [2, 2, 3])         // [2, 2]
 * ```
 */
export const setIntersect = binaryMatrixSet('setIntersect', (a1, a2): unknown[] => {
  const b1 = toFlatArray(a1);
  const b2 = toFlatArray(a2);
  if (b1.length === 0 || b2.length === 0) return [];
  return _intersect(b1, b2);
});

// =============================================================================
// setDifference — set difference (a1 minus a2)
// =============================================================================

/**
 * Create the difference of two (multi)sets: elements of a1 not in a2.
 * Multi-dimension arrays will be flattened before the operation.
 *
 * @example
 * ```typescript
 * setDifference([1, 2, 3, 4], [3, 4, 5, 6])  // [1, 2]
 * setDifference([1, 2, 2], [2])               // [1, 2]
 * ```
 */
export const setDifference = binaryMatrixSet('setDifference', (a1, a2): unknown[] => {
  const b1 = toFlatArray(a1);
  const b2 = toFlatArray(a2);
  if (b1.length === 0) return [];
  if (b2.length === 0) return b1;
  return _difference(b1, b2);
});

// =============================================================================
// setSymDifference — symmetric difference
// =============================================================================

/**
 * Create the symmetric difference of two (multi)sets.
 * Multi-dimension arrays will be flattened before the operation.
 *
 * @example
 * ```typescript
 * setSymDifference([1, 2, 3, 4], [3, 4, 5, 6])  // [1, 2, 5, 6]
 * ```
 */
export const setSymDifference = binaryMatrixSet('setSymDifference', (a1, a2): unknown[] => {
  const b1 = toFlatArray(a1);
  const b2 = toFlatArray(a2);
  if (b1.length === 0) return b2;
  if (b2.length === 0) return b1;
  return [..._difference(b1, b2), ..._difference(b2, b1)];
});

// =============================================================================
// setIsSubset — subset test
// =============================================================================

/**
 * Check whether a (multi)set is a subset of another (multi)set.
 * Every element of a1 (with multiplicity) must appear in a2.
 *
 * @example
 * ```typescript
 * setIsSubset([1, 2], [1, 2, 3])  // true
 * setIsSubset([1, 4], [1, 2, 3])  // false
 * setIsSubset([], [1, 2])         // true
 * ```
 */
export const setIsSubset = mathTyped('setIsSubset', {
  'Array, Array': (a1: unknown[], a2: unknown[]): boolean => {
    const b1 = toFlatArray(a1);
    const b2 = toFlatArray(a2);
    if (b1.length === 0) return true;
    if (b2.length === 0) return false;
    const id1 = identify(b1.slice().sort(naturalCompare));
    const id2 = identify(b2.slice().sort(naturalCompare));
    for (const elem of id1) {
      const found = id2.some(
        (e) => naturalCompare(e.value, elem.value) === 0 && e.identifier === elem.identifier
      );
      if (!found) return false;
    }
    return true;
  },
});

// =============================================================================
// setMultiplicity — count occurrences of element in multiset
// =============================================================================

/**
 * Count how many times a value appears in a multiset.
 *
 * @example
 * ```typescript
 * setMultiplicity(2, [1, 2, 2, 4])  // 2
 * setMultiplicity(1, [1, 2, 2, 4])  // 1
 * setMultiplicity(5, [1, 2, 2, 4])  // 0
 * ```
 */
export const setMultiplicity = mathTyped('setMultiplicity', {
  'any, Array': (e: unknown, a: unknown[]): number => {
    const b = toFlatArray(a);
    if (b.length === 0) return 0;
    let count = 0;
    for (const item of b) {
      if (naturalCompare(item, e) === 0) count++;
    }
    return count;
  },
});

// =============================================================================
// setPowerset — all subsets of a set
// =============================================================================

/**
 * Create the powerset of a (multi)set.
 * Returns all possible subsets ordered by size, then lexicographically.
 * A multi-dimension array will be flattened before the operation.
 *
 * @example
 * ```typescript
 * setPowerset([1, 2, 3])
 * // [[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]]
 * ```
 */
export const setPowerset = mathTyped('setPowerset', {
  Array: (a: unknown[]): unknown[][] => {
    const b = toFlatArray(a).sort(naturalCompare);
    if (b.length === 0) return [];
    const result: unknown[][] = [];
    const total = 1 << b.length; // 2^n subsets
    for (let mask = 0; mask < total; mask++) {
      const subset: unknown[] = [];
      for (let i = 0; i < b.length; i++) {
        if (mask & (1 << i)) {
          subset.push(b[i]);
        }
      }
      result.push(subset);
    }
    // Sort by subset size (stable — insertion order within same size is preserved)
    result.sort((x, y) => x.length - y.length);
    return result;
  },
});

// =============================================================================
// setDistinct — deduplicate a multiset
// =============================================================================

/**
 * Collect the distinct elements of a multiset.
 * A multi-dimension array will be flattened before the operation.
 *
 * @example
 * ```typescript
 * setDistinct([1, 1, 1, 2, 2, 3])  // [1, 2, 3]
 * ```
 */
export const setDistinct = mathTyped('setDistinct', {
  Array: (a: unknown[]): unknown[] => distinctOf(a),
  Matrix: (a: unknown) => setMatrixResult(distinctOf(a), a),
});

/**
 * The distinct entries of a flattened multiset, in natural order.
 *
 * @param a - An Array or a matrix.
 * @returns The distinct entries.
 */
function distinctOf(a: unknown): unknown[] {
  const b = toFlatArray(a).sort(naturalCompare);
  if (b.length === 0) return [];
  const result: unknown[] = [b[0]];
  for (let i = 1; i < b.length; i++) {
    if (naturalCompare(b[i], b[i - 1]) !== 0) {
      result.push(b[i]);
    }
  }
  return result;
}

// =============================================================================
// setSize — count elements in a multiset
// =============================================================================

/**
 * Count the number of elements of a (multi)set.
 * When the second argument is `true`, count only unique values.
 * A multi-dimension array will be flattened before the operation.
 *
 * @example
 * ```typescript
 * setSize([1, 2, 2, 4])         // 4
 * setSize([1, 2, 2, 4], true)   // 3
 * ```
 */
export const setSize = mathTyped('setSize', {
  Array: (a: unknown[]): number => toFlatArray(a).length,

  'Array, boolean': (a: unknown[], unique: boolean): number => {
    const b = toFlatArray(a);
    if (!unique || b.length === 0) return b.length;
    const sorted = b.slice().sort(naturalCompare);
    let count = 1;
    for (let i = 1; i < sorted.length; i++) {
      if (naturalCompare(sorted[i], sorted[i - 1]) !== 0) count++;
    }
    return count;
  },
});

// =============================================================================
// setCartesian — Cartesian product of two sets
// =============================================================================

/**
 * Create the Cartesian product of two (multi)sets.
 * Multi-dimension arrays will be flattened and values will be sorted before the operation.
 *
 * @example
 * ```typescript
 * setCartesian([1, 2], [3, 4])
 * // [[1, 3], [1, 4], [2, 3], [2, 4]]
 * ```
 */
export const setCartesian = binaryMatrixSet(
  'setCartesian',
  (a1, a2): unknown[][] => {
    const b1 = toFlatArray(a1).sort(naturalCompare);
    const b2 = toFlatArray(a2).sort(naturalCompare);
    if (b1.length === 0 || b2.length === 0) return [];
    const result: unknown[][] = [];
    for (const x of b1) {
      for (const y of b2) {
        result.push([x, y]);
      }
    }
    return result;
  },
  2
);

// =============================================================================
// Private implementation helpers (not exported)
// =============================================================================

/**
 * Compute the intersection of two flat arrays using identifier-based multiplicity tracking.
 */
function selectById(b1: unknown[], b2: unknown[], includeFound: boolean): unknown[] {
  const id1 = identify(b1.slice().sort(naturalCompare));
  const id2 = identify(b2.slice().sort(naturalCompare));
  const result: unknown[] = [];
  for (const elem of id1) {
    const found = id2.some(
      (e) => naturalCompare(e.value, elem.value) === 0 && e.identifier === elem.identifier
    );
    if (found === includeFound) result.push(elem.value);
  }
  return result;
}

function _intersect(b1: unknown[], b2: unknown[]): unknown[] {
  return selectById(b1, b2, true);
}

/**
 * Compute the difference of two flat arrays (b1 minus b2) using identifier-based multiplicity.
 */
function _difference(b1: unknown[], b2: unknown[]): unknown[] {
  return selectById(b1, b2, false);
}

// =============================================================================
// Barrel export
// =============================================================================

/**
 * All typed set functions.
 */
export const typedSet = {
  setUnion,
  setIntersect,
  setDifference,
  setSymDifference,
  setIsSubset,
  setMultiplicity,
  setPowerset,
  setDistinct,
  setSize,
  setCartesian,
};

// =============================================================================
// Multiset comparisons (complement `setIsSubset`/`setMultiplicity`)
// =============================================================================

type SetCollection = readonly unknown[] | { toArray(): unknown };

function multisetPredicate(name: string, predicate: (a: unknown[], b: unknown[]) => boolean) {
  return mathTyped(name, {
    'Array | Matrix, Array | Matrix': (a: SetCollection, b: SetCollection) =>
      predicate(toFlatArray(a), toFlatArray(b)),
  }) as (a: SetCollection, b: SetCollection) => boolean;
}

/**
 * True when every element of `b` (with multiplicity) appears in `a` — i.e.
 * `a` is a (multiset) superset of `b`. Complement of `setIsSubset`.
 *
 * @example
 * setIsSuperset([1, 2, 3], [1, 2])  // true
 * setIsSuperset([1, 2], [1, 2, 3])  // false
 */
export const setIsSuperset = /* @__PURE__ */ multisetPredicate(
  'setIsSuperset',
  (a, b) => setIsSubset(b, a) as boolean
);

/**
 * True when `a` and `b` are equal as multisets (same elements, same
 * multiplicities, order-independent).
 *
 * @example
 * setEqual([1, 2, 2], [2, 1, 2])  // true
 * setEqual([1, 2], [1, 2, 2])     // false
 */
export const setEqual = /* @__PURE__ */ multisetPredicate(
  'setEqual',
  (a, b) => a.length === b.length && (setIsSubset(a, b) as boolean)
);

/**
 * True when `a` and `b` share no elements (multiset intersection is empty).
 *
 * @example
 * setDisjoint([1, 2], [3, 4])  // true
 * setDisjoint([1, 2], [2, 3])  // false
 */
export const setDisjoint = /* @__PURE__ */ multisetPredicate(
  'setDisjoint',
  (a, b) => !a.some((left) => b.some((right) => naturalCompare(left, right) === 0))
);
