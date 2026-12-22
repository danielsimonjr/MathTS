/**
 * Fractional part function `frac(x) = x - fix(x)` (MATLAB `frac` and Wolfram
 * `FractionalPart` convention) supporting numbers, bigints, Fractions,
 * BigNumbers, arrays/matrices, and symbolic expression strings (#1618).
 *
 * @packageDocumentation
 */

import { BigNumber, Fraction, mathTyped } from '@danielsimonjr/mathts-core';
import {
  isDenseMatrix,
  isSparseMatrix,
  type DenseMatrix,
  type SparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import { inferIsInteger } from './assumptions-store.js';
import { bigRat, extractExactRat, formatBigRat, tryParseExpr } from './expr-ast.js';

function fracNumber(x: number): number {
  if (!Number.isFinite(x)) return NaN;
  const r = x - Math.trunc(x);
  return Object.is(r, -0) ? 0 : r;
}

function fracFraction(f: Fraction): Fraction {
  const rem = f.numerator % f.denominator;
  if (rem === 0n) return new Fraction(0n, 1n);
  return new Fraction(rem, f.denominator);
}

function fracBigNumber(x: BigNumber): BigNumber {
  if (!x.isFinite()) return new BigNumber(NaN);
  return x.minus(x.trunc());
}

function fracString(expr: string): string {
  const trimmed = expr.trim();
  if (trimmed.length === 0) {
    throw new SyntaxError('frac: expression cannot be empty');
  }
  const ast = tryParseExpr(trimmed);
  if (ast !== null) {
    const exact = extractExactRat(ast);
    if (exact !== null) {
      const rem = exact.num % exact.den;
      return formatBigRat(bigRat(rem, exact.den));
    }
    if (ast.kind === 'num' && Number.isFinite(ast.value)) {
      return String(fracNumber(ast.value));
    }
    if (inferIsInteger(ast)) {
      return '0';
    }
  }
  return `frac(${trimmed})`;
}

function fracArray(arr: unknown[]): unknown[] {
  return arr.map((item) => {
    if (Array.isArray(item)) return fracArray(item);
    return frac(item);
  });
}

/**
 * Compute the signed fractional part `x - fix(x)` (truncated toward zero),
 * matching MATLAB `frac` and Wolfram `FractionalPart`.
 *
 * - `frac(2.75)` → `0.75`
 * - `frac(-2.75)` → `-0.75`
 * - `frac(new Fraction(7, 3))` → `Fraction(1, 3)`
 * - `frac('7/3')` → `'1/3'`
 * - `frac('n')` (when `n` is assumed integer) → `'0'`
 * - `frac(NaN)` / `frac(±Infinity)` → `NaN`
 */
export const frac = mathTyped('frac', {
  number: fracNumber,
  bigint: (_n: bigint): bigint => 0n,
  Fraction: fracFraction,
  BigNumber: fracBigNumber,
  string: fracString,
  Array: fracArray,
  Float64Array: (arr: Float64Array): Float64Array => {
    const out = new Float64Array(arr.length);
    for (let i = 0; i < arr.length; i += 1) {
      out[i] = fracNumber(arr[i]);
    }
    return out;
  },
  Matrix: (m: DenseMatrix | SparseMatrix): DenseMatrix | SparseMatrix => {
    if (isDenseMatrix(m)) {
      return m.map((v: number) => fracNumber(v));
    }
    if (isSparseMatrix(m)) {
      return m.map((v: number) => fracNumber(v));
    }
    throw new TypeError('frac: expected a Matrix');
  },
});
