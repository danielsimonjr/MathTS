/**
 * Typed Logical Functions
 *
 * Polymorphic logical operations using typed-function for runtime dispatch.
 * Supports number, bigint, BigNumber, Fraction, Complex, and Unit types.
 *
 * Truthiness rules (a value is FALSY if):
 *   - number:    === 0 or NaN
 *   - bigint:    === 0n
 *   - BigNumber: .isZero() || .isNaN()
 *   - Complex:   re === 0 && im === 0
 *   - Fraction:  numerator === 0n (exact; never via toNumber)
 *   - Unit:      stored `value` is falsy in that value's type (not object presence).
 *                Offset units (degC) store the displayed magnitude, so 0 degC is 0.
 *   - any:       the matching rule above, else JS-falsy
 *
 * @packageDocumentation
 */

import { collectionBinaryRows, mapEachLeaf } from '@danielsimonjr/mathts-matrix/internal';
import {
  mathTyped,
  Complex,
  BigNumber,
  Fraction,
  isBigNumber,
  isComplex,
  isFraction,
  isUnitValue,
} from '@danielsimonjr/mathts-core';
import { isSymValue, makeSymValue, type SymValue } from '../shared/sym-brand.js';
import type { UnitInstance as Unit } from '@danielsimonjr/mathts-core';

// =============================================================================
// Internal helpers
// =============================================================================

/** The truth value of a symbolic operand that is a constant, or null. */
function knownTruth(v: SymValue): boolean | null {
  const t = v.expr.trim();
  if (t === 'false' || t === '0') return false;
  return t === 'true' || t === '1' ? true : null;
}

/** A symbolic condition as an operand: a condition with its own connectives gets parentheses. */
function groupLogical(expr: string): string {
  const t = expr.trim();
  return /&&|\|\||\b(?:xor|and|or)\b/.test(t) ? `(${t})` : t;
}

/** Return true when a number is logically truthy (not 0 and not NaN) */
function isTruthyNumber(x: number): boolean {
  return x !== 0 && !Number.isNaN(x);
}

/** Return true when a BigNumber is logically truthy */
function isTruthyBigNumber(x: BigNumber): boolean {
  return !x.isZero() && !x.isNaN();
}

/** Return true when a Complex is logically truthy (not the zero complex) */
function isTruthyComplex(x: Complex): boolean {
  return x.re !== 0 || x.im !== 0;
}

/** Return true when a Fraction is logically truthy (nonzero numerator). */
function isTruthyFraction(x: Fraction): boolean {
  return x.numerator !== 0n;
}

/** Truthiness of a Unit: the stored numeric value, not object presence. */
function isTruthyUnit(x: Unit): boolean {
  return isTruthy(x.value);
}

/**
 * Type-aware truthiness. `!!x` is wrong for boxed numeric types: a zero Unit,
 * Fraction, Complex, or BigNumber is a non-null object and would be truthy.
 */
function isTruthy(x: unknown): boolean {
  if (x === null || x === undefined) return false;
  if (typeof x === 'number') return isTruthyNumber(x);
  if (typeof x === 'bigint') return x !== 0n;
  if (typeof x === 'boolean') return x;
  if (isUnitValue(x)) return isTruthy((x as { value: unknown }).value);
  if (isFraction(x)) return isTruthyFraction(x);
  if (isComplex(x)) return isTruthyComplex(x);
  if (isBigNumber(x)) return isTruthyBigNumber(x);
  return !!x;
}

// =============================================================================
// not — logical NOT
// =============================================================================

/** The negation of a symbolic condition; two negations cancel. */
function symbolicNot(v: SymValue): boolean | SymValue {
  const known = knownTruth(v);
  if (known !== null) return !known;
  const t = v.expr.trim();
  const inner = /^!\(([^()]*)\)$/.exec(t) ?? /^!([A-Za-z_]\w*)$/.exec(t);
  if (inner !== null) return makeSymValue(inner[1]);
  return makeSymValue(/^[A-Za-z_]\w*$/.test(t) ? `!${t}` : `!(${t})`);
}

/**
 * Logical `not`. Flips the boolean value of a given parameter.
 *
 * @example
 * ```typescript
 * not(2)      // false
 * not(0)      // true
 * not(true)   // false
 * ```
 */
export const not = mathTyped('not', {
  number: (x: number): boolean => !isTruthyNumber(x),

  bigint: (x: bigint): boolean => x === 0n,

  BigNumber: (x: BigNumber): boolean => !isTruthyBigNumber(x),

  Complex: (x: Complex): boolean => !isTruthyComplex(x),

  Fraction: (x: Fraction): boolean => !isTruthyFraction(x),

  // Before `any`: a Unit is a non-null object, so `!!unit` is always true.
  Unit: (x: Unit): boolean => !isTruthyUnit(x),

  any: (x: unknown): boolean | SymValue => (isSymValue(x) ? symbolicNot(x) : !isTruthy(x)),

  'Array | Matrix': mapEachLeaf((self, x) => self(x)),
});

// =============================================================================
// and — logical AND
// =============================================================================

/** Combine operands into a symbolic conjunction when at least one operand is a `SymValue`. */
function symbolicAnd(values: readonly unknown[]): boolean | SymValue {
  const parts: string[] = [];
  for (const v of values) {
    const known = isSymValue(v) ? knownTruth(v) : isTruthy(v);
    if (known === false) return false;
    if (known === null) parts.push(groupLogical((v as SymValue).expr));
  }
  if (parts.length === 0) return true;
  if (parts.length === 1) return makeSymValue(parts[0]);
  return makeSymValue(parts.join(' && '));
}

/**
 * Logical `and`. Returns true when both inputs are truthy (non-zero/non-empty),
 * or a symbolic conjunction when any operand is a symbolic expression (`SymExpr`).
 *
 * @example
 * ```typescript
 * and(1, 2)   // true
 * and(0, 2)   // false
 * and(1, 2, 3) // true  (variadic)
 * ```
 */
export const and = mathTyped('and', {
  ...collectionBinaryRows('and'),
  'any, any': (a: unknown, b: unknown): boolean | SymValue =>
    isSymValue(a) || isSymValue(b) ? symbolicAnd([a, b]) : isTruthy(a) && isTruthy(b),

  'number, number': (a: number, b: number): boolean => isTruthyNumber(a) && isTruthyNumber(b),

  'bigint, bigint': (a: bigint, b: bigint): boolean => a !== 0n && b !== 0n,

  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): boolean =>
    isTruthyBigNumber(a) && isTruthyBigNumber(b),

  'Complex, Complex': (a: Complex, b: Complex): boolean => isTruthyComplex(a) && isTruthyComplex(b),

  'Fraction, Fraction': (a: Fraction, b: Fraction): boolean =>
    isTruthyFraction(a) && isTruthyFraction(b),

  'Fraction, number': (a: Fraction, b: number): boolean => isTruthyFraction(a) && isTruthyNumber(b),

  'number, Fraction': (a: number, b: Fraction): boolean => isTruthyNumber(a) && isTruthyFraction(b),

  'Unit, Unit': (a: Unit, b: Unit): boolean => isTruthyUnit(a) && isTruthyUnit(b),

  // Variadic: reduce-and over three or more arbitrary values.
  // Note: typed-function passes rest args as [[val1, val2, ...]], so rest[0]
  // is the flat array of remaining values.
  'any, any, ...any': (a: unknown, b: unknown, ...rest: unknown[]): boolean | SymValue => {
    const restArr = rest[0] as unknown[];
    if (isSymValue(a) || isSymValue(b) || restArr.some(isSymValue)) {
      return symbolicAnd([a, b, ...restArr]);
    }
    return isTruthy(a) && isTruthy(b) && restArr.every(isTruthy);
  },
});

// =============================================================================
// or — logical OR
// =============================================================================

/** Combine operands into a symbolic disjunction when at least one operand is a `SymValue`. */
function symbolicOr(values: readonly unknown[]): boolean | SymValue {
  const parts: string[] = [];
  for (const v of values) {
    const known = isSymValue(v) ? knownTruth(v) : isTruthy(v);
    if (known === true) return true;
    if (known === null) parts.push(groupLogical((v as SymValue).expr));
  }
  if (parts.length === 0) return false;
  return makeSymValue(parts.join(' || '));
}

/**
 * Logical `or`. Returns true when at least one input is truthy, or a symbolic disjunction when an
 * operand is a symbolic expression (`SymExpr`) and no other operand is true.
 *
 * @example
 * ```typescript
 * or(0, 2)    // true
 * or(0, 0)    // false
 * or(0, 0, 1) // true  (variadic)
 * ```
 */
export const or = mathTyped('or', {
  ...collectionBinaryRows('or'),
  'any, any': (a: unknown, b: unknown): boolean | SymValue =>
    isSymValue(a) || isSymValue(b) ? symbolicOr([a, b]) : isTruthy(a) || isTruthy(b),

  'number, number': (a: number, b: number): boolean => isTruthyNumber(a) || isTruthyNumber(b),

  'bigint, bigint': (a: bigint, b: bigint): boolean => a !== 0n || b !== 0n,

  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): boolean =>
    isTruthyBigNumber(a) || isTruthyBigNumber(b),

  'Complex, Complex': (a: Complex, b: Complex): boolean => isTruthyComplex(a) || isTruthyComplex(b),

  'Fraction, Fraction': (a: Fraction, b: Fraction): boolean =>
    isTruthyFraction(a) || isTruthyFraction(b),

  'Fraction, number': (a: Fraction, b: number): boolean => isTruthyFraction(a) || isTruthyNumber(b),

  'number, Fraction': (a: number, b: Fraction): boolean => isTruthyNumber(a) || isTruthyFraction(b),

  'Unit, Unit': (a: Unit, b: Unit): boolean => isTruthyUnit(a) || isTruthyUnit(b),

  // Variadic: reduce-or over three or more arbitrary values.
  // Note: typed-function passes rest args as [[val1, val2, ...]], so rest[0]
  // is the flat array of remaining values.
  'any, any, ...any': (a: unknown, b: unknown, ...rest: unknown[]): boolean | SymValue => {
    const restArr = rest[0] as unknown[];
    if (isSymValue(a) || isSymValue(b) || restArr.some(isSymValue)) {
      return symbolicOr([a, b, ...restArr]);
    }
    return isTruthy(a) || isTruthy(b) || restArr.some(isTruthy);
  },
});

// =============================================================================
// xor — logical XOR
// =============================================================================

/** Combine operands into a symbolic exclusive or; a known true operand negates the rest. */
function symbolicXor(values: readonly unknown[]): boolean | SymValue {
  const parts: string[] = [];
  let flip = false;
  for (const v of values) {
    const known = isSymValue(v) ? knownTruth(v) : isTruthy(v);
    if (known === null) parts.push(groupLogical((v as SymValue).expr));
    else flip = flip !== known;
  }
  if (parts.length === 0) return flip;
  const joined = makeSymValue(parts.join(' xor '));
  return flip ? symbolicNot(joined) : joined;
}

/**
 * Logical `xor`. Returns true when exactly one input is truthy, or a symbolic condition when an
 * operand is a symbolic expression (`SymExpr`).
 *
 * @example
 * ```typescript
 * xor(1, 0)   // true
 * xor(1, 2)   // false
 * xor(1, 0, 0) // true  (variadic: odd number of truthy values)
 * ```
 */
export const xor = mathTyped('xor', {
  ...collectionBinaryRows('xor'),
  'any, any': (a: unknown, b: unknown): boolean | SymValue =>
    isSymValue(a) || isSymValue(b) ? symbolicXor([a, b]) : isTruthy(a) !== isTruthy(b),

  'number, number': (a: number, b: number): boolean => isTruthyNumber(a) !== isTruthyNumber(b),

  'bigint, bigint': (a: bigint, b: bigint): boolean => (a !== 0n) !== (b !== 0n),

  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): boolean =>
    isTruthyBigNumber(a) !== isTruthyBigNumber(b),

  'Complex, Complex': (a: Complex, b: Complex): boolean =>
    isTruthyComplex(a) !== isTruthyComplex(b),

  'Fraction, Fraction': (a: Fraction, b: Fraction): boolean =>
    isTruthyFraction(a) !== isTruthyFraction(b),

  'Fraction, number': (a: Fraction, b: number): boolean =>
    isTruthyFraction(a) !== isTruthyNumber(b),

  'number, Fraction': (a: number, b: Fraction): boolean =>
    isTruthyNumber(a) !== isTruthyFraction(b),

  'Unit, Unit': (a: Unit, b: Unit): boolean => isTruthyUnit(a) !== isTruthyUnit(b),

  // Variadic: reduce-xor over three or more values (true when odd count are truthy).
  // Note: typed-function passes rest args as [[val1, val2, ...]], so rest[0]
  // is the flat array of remaining values.
  'any, any, ...any': (a: unknown, b: unknown, ...rest: unknown[]): boolean | SymValue => {
    const restArr = rest[0] as unknown[];
    if (isSymValue(a) || isSymValue(b) || restArr.some(isSymValue)) {
      return symbolicXor([a, b, ...restArr]);
    }
    let result = isTruthy(a) !== isTruthy(b);
    for (const v of restArr) {
      result = result !== isTruthy(v);
    }
    return result;
  },
});

/**
 * Logical `xnor`, the negation of `xor` (Wolfram `Xnor`): true when an even number of inputs is
 * truthy. Arrays and matrices work element by element, as in `xor`. `xnor()` is true and
 * `xnor(a)` is `not(a)`.
 *
 * @example
 * ```typescript
 * xnor(1, 0)   // false
 * xnor(1, 2)   // true
 * xnor(1, 1, 1) // false (odd number of truthy values)
 * ```
 */
export const xnor = mathTyped('xnor', {
  '': (): boolean => true,
  any: (a: unknown): unknown => not(a),
  'any, any': (a: unknown, b: unknown): unknown => not(xor(a, b)),
  // typed-function passes the rest arguments as one array.
  'any, any, ...any': (a: unknown, b: unknown, rest: unknown[]): unknown =>
    not(rest.reduce((acc, v) => xor(acc, v), xor(a, b))),
});

// =============================================================================
// nullish — nullish coalescing (??)
// =============================================================================

/**
 * Nullish coalescing operator (??).
 * Returns `b` when `a` is `null` or `undefined`, otherwise returns `a`.
 *
 * Unlike `or`, a value of `0`, `false`, or `''` is NOT considered nullish.
 *
 * @example
 * ```typescript
 * nullish(null, 5)        // 5
 * nullish(undefined, 5)  // 5
 * nullish(0, 5)          // 0   (not nullish!)
 * nullish(false, 5)      // false
 * ```
 */
export const nullish = mathTyped('nullish', {
  // Collections use the factory implementation (element-wise, dimension checks).
  ...collectionBinaryRows('nullish'),

  // Scalars: preserve the left operand when it is not nullish.
  'number, any': (a: number, _b: unknown): number => a,
  'bigint, any': (a: bigint, _b: unknown): bigint => a,
  'BigNumber, any': (a: BigNumber, _b: unknown): BigNumber => a,
  'Complex, any': (a: Complex, _b: unknown): Complex => a,
  'Fraction, any': (a: Fraction, _b: unknown): Fraction => a,
  'Unit, any': (a: Unit, _b: unknown): Unit => a,
  'boolean, any': (a: boolean, _b: unknown): boolean => a,
  'string, any': (a: string, _b: unknown): string => a,
  'null, any': (_a: null, b: unknown): unknown => b,
  'undefined, any': (_a: undefined, b: unknown): unknown => b,
  'any, any': (a: unknown, b: unknown): unknown => a ?? b,
}) as {
  <Left, Right>(left: Left, right: Right): Left extends null | undefined ? Right : Left;
  readonly signatures: Readonly<Record<string, (...args: unknown[]) => unknown>>;
};

// =============================================================================
// Barrel export
// =============================================================================

/**
 * All typed logical functions.
 */
export const typedLogical = {
  not,
  and,
  or,
  xor,
  nullish,
};
