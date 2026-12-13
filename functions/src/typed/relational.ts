/**
 * Typed Relational Functions
 *
 * Polymorphic relational operations using typed-function for runtime dispatch.
 * Supports number, BigNumber, Fraction, Complex, bigint, boolean, string, and Array types.
 *
 * These are clean implementations using mathTyped dispatch — the activated
 * mathjs-derived layer under functions/src/relational/ is left untouched here
 * and used only as an algorithm reference.
 *
 * Semantics follow the mathjs convention:
 *   - nearlyEqual tolerance is the relTol / absTol of the active config, read on every call
 *     (the process-wide `config()` or a `runWithConfig` overlay; #1844).
 *   - deepEqual recurses over nested arrays; non-array scalars delegate to equalScalar.
 *   - compareNatural orders mixed types by type name (natural sort) as a tiebreak.
 *   - compareText is pure lexicographic (locale-independent).
 *   - equalText delegates to compareText === 0.
 *   - equalScalar uses tolerance for number/BigNumber/Complex; exact for others.
 *   - unequal is the negation of equalScalar (with null/undefined strict handling).
 *   - compareUnits requires same-base units; delegates value comparison recursively.
 *
 * @packageDocumentation
 */

import { compareArrays, compareMatricesAndArrays } from '../relational/compare-collections.js';
import { naturalSort } from '../relational/natural-sort.js';
import {
  mathTyped,
  Complex,
  BigNumber,
  Fraction,
  Unit,
  isBigNumber,
  isComplex,
  isFraction,
  isUnit,
} from '@danielsimonjr/mathts-core';
import { arraySize, broadcastArrays, broadcastSizes } from '@danielsimonjr/mathts-core/internal';
import {
  factoryIsDenseMatrix as isDenseMatrix,
  factoryIsSparseMatrix as isSparseMatrix,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { isMatrix as isPublicMatrix } from '../utils/matrix-predicates.js';
import { denseOfSize } from '@danielsimonjr/mathts-matrix/internal';
import {
  tolEqualBigNumber,
  tolEqualComplex,
  tolEqualNumber,
} from '../relational/live-tolerance.js';
import { collectionBinaryRows, unitSiValue, unitsEqual } from './collection-binary.js';
import {
  isDenseMatrix as isNativeDense,
  isSparseMatrix as isNativeSparse,
} from '@danielsimonjr/mathts-matrix';
import { matrixResult } from '../shared/vector-transform.js';

// =============================================================================
// Internal helpers
// =============================================================================

/**
 * Determine the mathjs-style type name of a value.
 * Used by compareNatural for cross-type ordering.
 */
function typeNameOf(x: unknown): string {
  if (x === null) return 'null';
  if (x === undefined) return 'undefined';
  if (typeof x === 'boolean') return 'boolean';
  if (typeof x === 'number') return 'number';
  if (typeof x === 'bigint') return 'bigint';
  if (typeof x === 'string') return 'string';
  // The brand tests also accept a value of a second copy of core (#1033).
  if (isComplex(x)) return 'Complex';
  if (isBigNumber(x)) return 'BigNumber';
  if (isFraction(x)) return 'Fraction';
  if (isUnit(x)) return 'Unit';
  if (Array.isArray(x)) return 'Array';
  if (isDenseMatrix(x)) return 'DenseMatrix';
  if (isSparseMatrix(x)) return 'SparseMatrix';
  if (typeof x === 'object') return 'Object';
  return typeof x;
}

/**
 * Compare two plain objects by sorted keys, then by values.
 */
function compareObjects(
  cmp: (a: unknown, b: unknown) => number,
  x: Record<string, unknown>,
  y: Record<string, unknown>
): number {
  const kx = Object.keys(x).sort(naturalSort as (a: string, b: string) => number);
  const ky = Object.keys(y).sort(naturalSort as (a: string, b: string) => number);
  const kc = compareArrays(cmp, kx, ky);
  if (kc !== 0) return kc;
  for (let i = 0; i < kx.length; i++) {
    const vc = cmp(x[kx[i]], y[ky[i]]);
    if (vc !== 0) return vc;
  }
  return 0;
}

// =============================================================================
// equalScalar — scalar tolerance-aware equality
// =============================================================================

/**
 * Test whether two scalar values are nearly equal.
 *
 * Uses configured relTol / absTol for number, BigNumber, and Complex.
 * Uses exact equality for Fraction, bigint, and boolean.
 * null and undefined only equal themselves.
 *
 * @example
 * ```typescript
 * equalScalar(1, 1)                             // true
 * equalScalar(1, 1 + 1e-16)                     // true (within tolerance)
 * equalScalar(new Fraction(1, 3), new Fraction(1, 3))  // true
 * equalScalar(null, null)                        // true
 * equalScalar(null, 0)                           // false
 * ```
 */
export const equalScalar = mathTyped('equalScalar', {
  'boolean, boolean': (x: boolean, y: boolean): boolean => x === y,

  'number, number': (x: number, y: number): boolean => tolEqualNumber(x, y),

  'bigint, bigint': (x: bigint, y: bigint): boolean => x === y,

  'BigNumber, BigNumber': (x: BigNumber, y: BigNumber): boolean => tolEqualBigNumber(x, y),

  'Fraction, Fraction': (x: Fraction, y: Fraction): boolean => x.equals(y),

  'Complex, Complex': (x: Complex, y: Complex): boolean => tolEqualComplex(x, y),

  'string, string': (x: string, y: string): boolean => x === y,

  // null / undefined strict identity
  'null, null': (_x: null, _y: null): boolean => true,

  'any, any': (x: unknown, y: unknown): boolean => {
    if (x === null || y === null) return x === null && y === null;
    if (x === undefined || y === undefined) return x === undefined && y === undefined;
    // Fallback: structural string comparison for unrecognised types
    return JSON.stringify(x) === JSON.stringify(y);
  },
});

// =============================================================================
// unequal — negation of equalScalar with null/undefined strict handling
// =============================================================================

/**
 * Test whether two values are unequal.
 *
 * null and undefined are compared strictly: null is only equal to null,
 * undefined is only equal to undefined.
 *
 * @example
 * ```typescript
 * unequal(2 + 2, 3)       // true
 * unequal(2 + 2, 4)       // false
 * unequal(0, null)         // true
 * ```
 */
export const unequal = mathTyped('unequal', {
  // Two Units are equal when they measure one quantity in one dimension, whatever their display
  // units are: `1 m` and `100 cm` are equal, as `equal` says. The structural fallback of
  // `equalScalar` compares the display unit too, so it called them unequal while the collection
  // rows below (the factory function) called them equal.
  'Unit, Unit': (x: Unit, y: Unit): boolean => !unitsEqual(x, y),
  'any, any': (x: unknown, y: unknown): boolean => {
    if (x === null) return y !== null;
    if (y === null) return x !== null;
    if (x === undefined) return y !== undefined;
    if (y === undefined) return x !== undefined;
    return !equalScalar(x, y);
  },
  // An Array or a matrix against any operand: the element-wise result of mathjs (#975). A
  // collection is never null, so a null operand keeps the rule above: unequal.
  ...collectionBinaryRows('unequal', true),
});

// =============================================================================
// deepEqual — element-wise recursive equality over arrays/scalars
// =============================================================================

/**
 * Test element-wise whether two arrays (or scalars) are equal.
 *
 * For arrays: recursively tests each element pair; arrays of different lengths
 * are unequal. For scalars: delegates to equalScalar.
 *
 * @example
 * ```typescript
 * deepEqual(2, 4)               // false
 * deepEqual([2, 5, 1], [2, 5, 1])  // true
 * deepEqual([2, 5, 1], [2, 7, 1])  // false
 * deepEqual([[1, 2], [3, 4]], [[1, 2], [3, 4]])  // true
 * ```
 */
export const deepEqual = mathTyped('deepEqual', {
  'any, any': (x: unknown, y: unknown): boolean => {
    return _deepEqual(
      (x as { valueOf?: () => unknown }).valueOf ? (x as { valueOf: () => unknown }).valueOf() : x,
      (y as { valueOf?: () => unknown }).valueOf ? (y as { valueOf: () => unknown }).valueOf() : y
    );
  },
});

function _deepEqual(x: unknown, y: unknown): boolean {
  if (Array.isArray(x)) {
    if (!Array.isArray(y)) return false;
    if (x.length !== y.length) return false;
    for (let i = 0; i < x.length; i++) {
      if (!_deepEqual(x[i], y[i])) return false;
    }
    return true;
  }
  if (Array.isArray(y)) return false;
  return equalScalar(x, y) as boolean;
}

// =============================================================================
// compareText — lexicographic string comparison
// =============================================================================

/**
 * Compare two strings lexically (case-sensitive, locale-independent).
 * Returns 1 when x > y, -1 when x < y, and 0 when x == y.
 *
 * @example
 * ```typescript
 * compareText('B', 'A')   // 1
 * compareText('2', '10')  // 1  (lexicographic; '2' > '1')
 * compareText('a', 'a')   // 0
 * ```
 */
/**
 * The collection rows of `compareText` and `equalText`: the function on each pair of elements,
 * through the public function itself (so an element follows the scalar rows above), with a
 * scalar operand paired with every element and two collections broadcast to one size. Boxed
 * matrix operands give a `matrix()` result, while native matrices preserve their dense/sparse
 * family for numeric results. Boolean results (such as `equalText`) remain boxed because native
 * numeric storage cannot represent booleans; Arrays give an Array.
 */
function textElementwiseRows(preserveNative = false) {
  const each = mathTyped.referToSelf(
    (self) =>
      (x: unknown, y: unknown): unknown =>
        textElementwise(self as (a: unknown, b: unknown) => unknown, x, y, preserveNative)
  );
  return { 'Array | Matrix, any': each, 'any, Array | Matrix': each };
}

function textElementwise(
  scalar: (a: unknown, b: unknown) => unknown,
  x: unknown,
  y: unknown,
  preserveNative: boolean
) {
  const a = nestedOf(x);
  const b = nestedOf(y);
  let result: unknown[];
  let size: number[];
  if (!Array.isArray(a)) {
    result = mapNested(b as unknown[], (e) => scalar(a, e));
    size = sizeOf(y);
  } else if (!Array.isArray(b)) {
    result = mapNested(a, (e) => scalar(e, b));
    size = sizeOf(x);
  } else {
    const [left, right] = broadcastArrays(a as never, b as never) as [unknown[], unknown[]];
    result = zipLeaves(left, right, scalar);
    size = broadcastSizes(sizeOf(x), sizeOf(y));
  }
  if (preserveNative && size.length === 2) {
    const nativeLeft = isNativeDense(x) || isNativeSparse(x) ? x : undefined;
    const nativeRight = isNativeDense(y) || isNativeSparse(y) ? y : undefined;
    const boxedLeft = isPublicMatrix(x) && !nativeLeft;
    const boxedRight = isPublicMatrix(y) && !nativeRight;
    const operand = nativeLeft ?? nativeRight;
    if (operand && !boxedLeft && !boxedRight) {
      return matrixResult(operand, result as number[][], [size[0]!, size[1]!]);
    }
  }
  return isPublicMatrix(x) || isPublicMatrix(y) ? denseOfSize(result, size) : result;
}

/** The size of a collection operand (a matrix's own size, not the size of its entries). */
function sizeOf(x: unknown): number[] {
  if (!isPublicMatrix(x)) return arraySize(x as unknown[]);
  const m = x as { size?: () => number[]; rows?: number; cols?: number };
  return typeof m.size === 'function' ? m.size() : [m.rows ?? 0, m.cols ?? 0];
}

/** A matrix of either family as its nested entries; any other value as it is. */
function nestedOf(x: unknown): unknown {
  return isPublicMatrix(x) ? (x as { toArray(): unknown[] }).toArray() : x;
}

/** `f` on each element of a nested array. */
function mapNested(a: unknown[], f: (x: unknown) => unknown): unknown[] {
  return a.map((x) => (Array.isArray(x) ? mapNested(x, f) : f(x)));
}

/** `f` on the elements at the same position of two nested arrays of one size. */
function zipLeaves(a: unknown[], b: unknown[], f: (x: unknown, y: unknown) => unknown): unknown[] {
  return a.map((x, i) => (Array.isArray(x) ? zipLeaves(x, b[i] as unknown[], f) : f(x, b[i])));
}

export const compareText = mathTyped('compareText', {
  'string, string': (x: string, y: string): number => {
    return x < y ? -1 : x > y ? 1 : 0;
  },

  'any, any': (x: unknown, y: unknown): number => {
    const sx = String(x);
    const sy = String(y);
    return sx < sy ? -1 : sx > sy ? 1 : 0;
  },
  // A collection operand is compared element-wise, as every relational function is:
  // compareText("B", ["A", "B", "C"]) is [1, 0, -1]. The scalar row above compared "B" with the
  // joined text "A,B,C" (#1878, #1874).
  ...textElementwiseRows(true),
});

// =============================================================================
// equalText — string equality (compareText === 0)
// =============================================================================

/**
 * Check equality of two strings. Comparison is case-sensitive.
 *
 * @example
 * ```typescript
 * equalText('Hello', 'Hello')  // true
 * equalText('a', 'A')          // false
 * ```
 */
export const equalText = mathTyped('equalText', {
  'any, any': (x: unknown, y: unknown): boolean => {
    return (compareText(x, y) as number) === 0;
  },
  // Element-wise for a collection operand: equalText("B", ["A", "B", "C"]) is
  // [false, true, false] (#1878, #1874).
  ...textElementwiseRows(),
});

// =============================================================================
// compareNatural — natural sort comparison across mixed types
// =============================================================================

/**
 * Compare two values of any type in a deterministic, natural way.
 *
 * Numeric types (number, BigNumber, Fraction, bigint) compare by their exact value, with no
 * tolerance: the order is the one a sort needs, so `compareNatural(1, 1 + 1e-13)` is -1 where
 * `compare` gives 0. (The mathjs `compareNatural` uses `compare`; the compat package has it.)
 * For strings, uses natural sort (so "10" > "2").
 * For Complex numbers, compares real part first then imaginary.
 * For arrays, compares element-by-element then by length.
 * For objects, compares sorted keys then values.
 * For mixed types, orders by type name (natural sort as tiebreak).
 *
 * Returns 1 when x > y, -1 when x < y, and 0 when x == y.
 *
 * @example
 * ```typescript
 * compareNatural(6, 1)                // 1
 * compareNatural('10', '2')           // 1  (natural sort)
 * compareNatural([1, 2, 4], [1, 2, 3])  // 1
 * compareNatural({a: 2}, {a: 4})     // -1
 * ```
 */
export const compareNatural = mathTyped('compareNatural', {
  'any, any': (x: unknown, y: unknown): number => _compareNatural(x, y),
});

function _compareNatural(x: unknown, y: unknown): number {
  const typeX = typeNameOf(x);
  const typeY = typeNameOf(y);

  // Numeric types — use tolerant comparison, tiebreak by type name
  const numericTypes = new Set(['number', 'BigNumber', 'Fraction', 'bigint']);
  if (numericTypes.has(typeX) && numericTypes.has(typeY)) {
    const c = _numericCompare(x, y);
    if (c !== 0) return c;
    return naturalSort(typeX, typeY) as number;
  }

  // Compare collection contents before using the storage type as a tiebreak.
  const collectionTypes = ['Array', 'DenseMatrix', 'SparseMatrix'];
  if (collectionTypes.includes(typeX) || collectionTypes.includes(typeY)) {
    const c = compareMatricesAndArrays(_compareNatural, x, y);
    if (c !== 0) return c;
    return naturalSort(typeX, typeY) as number;
  }

  // Different types: order by type name
  if (typeX !== typeY) {
    return naturalSort(typeX, typeY) as number;
  }

  // Same type dispatch
  if (typeX === 'Complex') {
    const cx = x as Complex;
    const cy = y as Complex;
    if (cx.re > cy.re) return 1;
    if (cx.re < cy.re) return -1;
    if (cx.im > cy.im) return 1;
    if (cx.im < cy.im) return -1;
    return 0;
  }

  if (typeX === 'Unit') {
    const left = x as Unit;
    const right = y as Unit;
    if (left.equalBase(right)) return _compareNatural(unitSiValue(left), unitSiValue(right));
    return compareArrays(_compareNatural, [...left.formatUnits()], [...right.formatUnits()]);
  }

  if (typeX === 'boolean') {
    return (x as boolean) === (y as boolean) ? 0 : (x as boolean) ? 1 : -1;
  }

  if (typeX === 'string') {
    return naturalSort(x as string, y as string) as number;
  }

  if (typeX === 'Object') {
    return compareObjects(
      _compareNatural,
      x as Record<string, unknown>,
      y as Record<string, unknown>
    );
  }

  if (typeX === 'null' || typeX === 'undefined') {
    return 0;
  }

  throw new TypeError('Unsupported type for compareNatural: "' + typeX + '"');
}

/**
 * Compare two values of potentially mixed numeric types, returning -1, 0, or 1.
 */
function _numericCompare(x: unknown, y: unknown): number {
  // Two values of one exact type compare exactly. A cast to number loses the digits past 2^53,
  // so two BigNumbers or two Fractions that differ there would compare as equal. No tolerance
  // applies here: a sort needs an order in which only identical values are equal.
  if (isFraction(x) && isFraction(y)) return Fraction.compare(x, y);
  if (typeof x === 'bigint' && typeof y === 'bigint') return x > y ? 1 : x < y ? -1 : 0;
  if (isBigNumber(x) && isBigNumber(y) && !x.isNaN() && !y.isNaN()) {
    return BigNumber.compare(x, y);
  }

  // Mixed types compare as numbers. NaN sorts after every other value; two NaN values are equal.
  const nx = _toNumber(x);
  const ny = _toNumber(y);
  if (Number.isNaN(nx) && Number.isNaN(ny)) return 0;
  if (Number.isNaN(nx)) return 1;
  if (Number.isNaN(ny)) return -1;
  return nx > ny ? 1 : nx < ny ? -1 : 0;
}

/** The number value of a number, a bigint, a BigNumber or a Fraction. */
function _toNumber(v: unknown): number {
  if (isBigNumber(v)) return v.toNumber();
  if (isFraction(v)) return (v as unknown as { valueOf(): number }).valueOf();
  if (typeof v === 'bigint') return Number(v);
  return v as number;
}

// =============================================================================
// compareUnits — compare two Unit values (requires same base)
// =============================================================================

/**
 * Interface for the duck-typed Unit object used by compareUnits.
 * The full Unit class lives in the activated mathjs-derived layer; we duck-type here.
 */
interface DuckUnit {
  /** Test whether this unit has the same dimensional base as another. */
  equalBase(other: DuckUnit): boolean;
  /** Return the value type string (e.g. 'number', 'BigNumber'). */
  valueType(): string;
  /** The numeric value of the unit (after dimensional reduction). */
  value: unknown;
}

/**
 * Compare two Unit values.
 *
 * Both units must have the same dimensional base; otherwise an error is thrown.
 * The underlying numeric values are then compared using compareNatural.
 *
 * @example
 * ```typescript
 * // compareUnits(math.unit('5 cm'), math.unit('40 mm'))  // 1  (5 cm > 4 cm)
 * ```
 */
export const compareUnits = mathTyped('compareUnits', {
  'any, any': (x: unknown, y: unknown): number => {
    const ux = x as DuckUnit;
    const uy = y as DuckUnit;

    // Both must be Unit-like (duck typing: have equalBase method)
    if (
      typeof (ux as { equalBase?: unknown }).equalBase !== 'function' ||
      typeof (uy as { equalBase?: unknown }).equalBase !== 'function'
    ) {
      throw new TypeError('compareUnits: both arguments must be Unit values');
    }

    if (!ux.equalBase(uy)) {
      throw new Error('Cannot compare units with different bases');
    }

    return _compareNatural(unitSiValue(ux), unitSiValue(uy));
  },
});

// =============================================================================
// Barrel export
// =============================================================================

/**
 * All typed relational functions.
 */
export const typedRelational = {
  equalScalar,
  unequal,
  deepEqual,
  compareText,
  equalText,
  compareNatural,
  compareUnits,
};
