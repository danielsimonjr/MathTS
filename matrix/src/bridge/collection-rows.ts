import { mathTyped, type Fraction, type ReferToSelf } from '@danielsimonjr/mathts-core';
/**
 * The row that sends a Fraction argument of a real transcendental function to its number row
 * (#1872): exp, log, sin, … of a rational are irrational in general, so the number is the honest
 * result. Before, a Fraction took the Fraction→Complex conversion and `exp(fraction(0))` was the
 * Complex 1. The number row keeps its own rules (a negative argument of `log`, `predictable`).
 */
export function fractionAsNumberRow(): { Fraction: ReferToSelf } {
  return {
    Fraction: mathTyped.referToSelf(
      (self) =>
        (x: Fraction): unknown =>
          (self as unknown as (v: number) => unknown)(x.valueOf())
    ),
  };
}

/** A binary operation. */
export type BinaryFn = (a: unknown, b: unknown) => unknown;

/** Collection signatures in both operand orders for a binary factory. */
export function binaryRows(call: BinaryFn): Record<string, BinaryFn> {
  return {
    'Array, any': call,
    'any, Array': call,
    'DenseMatrix, any': call,
    'any, DenseMatrix': call,
    'SparseMatrix, any': call,
    'any, SparseMatrix': call,
  };
}
