/**
 * Shared numeric-vector handling for statistics reductions (G19).
 *
 * Empty-input convention (documented in statistics/README): `mean`, `median`,
 * `mode`, `variance`, and `std` return `NaN` on length 0 (no throw). `mode`
 * otherwise returns the list of modes.
 */
import { flatten } from '@danielsimonjr/mathts-core/internal';
import { isBigNumber } from '@danielsimonjr/mathts-core/internal';
import { factoryChecks } from '@danielsimonjr/mathts-core/factory-substrate';
const { isNumber } = factoryChecks;

/**
 * An exact order for order statistics. Numbers and BigNumbers compare exactly; every other
 * type (Fraction, Unit) uses `compare`. `compare` treats values within the config `relTol` as
 * equal, so a selection with it gives a result that depends on the input order (#1292).
 */
export function exactOrder(
  compare: (a: unknown, b: unknown) => unknown
): (a: unknown, b: unknown) => number {
  return (a, b) => {
    if (isBigNumberWithMethods(a) && (isBigNumberWithMethods(b) || isNumber(b))) return a.cmp(b);
    if (isNumber(a) && isBigNumberWithMethods(b)) return -b.cmp(a);
    if (isNumber(a) && isNumber(b)) return a < b ? -1 : a > b ? 1 : 0;
    return Number(compare(a, b));
  };
}

import {
  copyToNumberArray,
  isFloatTyped,
  type FloatTyped,
} from '@danielsimonjr/mathts-matrix/internal';

/** A BigNumber seen through the duck-typed guard, with the methods the order statistics call. */
interface BigNumberMethods {
  cmp(other: number | BigNumberMethods): number;
  eq(other: number | BigNumberMethods): boolean;
  mul(other: number): unknown;
  isNaN(): boolean;
}
function isBigNumberWithMethods(x: unknown): x is BigNumberMethods {
  return isBigNumber(x);
}

interface MatrixLike {
  valueOf(): unknown[] | unknown[][];
}

/** Flatten factory inputs: plain array, matrix `toArray`/`valueOf`, or typed array (no `Array.from`). */
export function flattenForStatistics(array: unknown[] | MatrixLike | FloatTyped): unknown[] {
  if (isFloatTyped(array)) {
    return copyToNumberArray(array) as unknown[];
  }
  if (
    array &&
    typeof array === 'object' &&
    'toArray' in array &&
    typeof array.toArray === 'function'
  ) {
    return flatten(array.toArray()) as unknown[];
  }
  return flatten((array as MatrixLike).valueOf()) as unknown[];
}

/** True when every element strictly equals the first (variance is exactly 0). */
export function isConstantArrayLike(xs: ArrayLike<number>): boolean {
  const n = xs.length;
  if (n < 2) return true;
  const x0 = xs[0];
  for (let i = 1; i < n; i++) {
    if (xs[i] !== x0) return false;
  }
  return true;
}

/** Copy two equally-sized typed arrays into `number[]` pairs for Pearson `corr`. */
export function typedArrayPairToNumbers(A: FloatTyped, B: FloatTyped): [number[], number[]] {
  if (A.length !== B.length) {
    throw new SyntaxError(
      `Dimension mismatch. Array A and B must have the same number of elements.`
    );
  }
  return [copyToNumberArray(A), copyToNumberArray(B)];
}
