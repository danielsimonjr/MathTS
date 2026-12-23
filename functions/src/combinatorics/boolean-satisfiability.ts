/**
 * Majority vote, satisfying assignments of a Boolean function, and unateness (#1664).
 *
 * A Boolean function has any form that `booleanTable` accepts: a formula string such as
 * `'a & (b | !c)'`, an expression node, a `BooleanFunction` object, or a predicate function of
 * booleans. The variables of a formula are its names in alphabetical order; a predicate or a
 * `BooleanFunction` object of `n` arguments has the variables `x0, x1, ...`. The functions here
 * use the full truth table, so the limit is 20 variables.
 *
 * @packageDocumentation
 */

import {
  booleanVariables,
  isLogicalTruthy,
  popcount32,
  resolveToBits,
  type BooleanExprInput,
} from './boolean-algebra.js';

/**
 * Majority vote (Wolfram `Majority`): `true` when more than half of the arguments are truthy.
 * A tie, and the empty call, give `false`.
 *
 * @param args - Truthy/falsy operands (`NaN`, zero, `null` and `undefined` count as false)
 * @returns `true` for a strict majority of truthy arguments
 * @example
 * ```typescript
 * majority(true, false, true); // true
 * majority(true, false); // false
 * ```
 */
export function majority(...args: readonly unknown[]): boolean {
  let count = 0;
  for (let i = 0; i < args.length; i++) if (isLogicalTruthy(args[i])) count++;
  return 2 * count > args.length;
}

/**
 * Number of assignments that make `expr` true (Wolfram `SatisfiabilityCount`).
 *
 * @param expr - Boolean function (see the file comment)
 * @param vars - Variables to count over; a variable that `expr` does not use doubles the count
 * @returns Count in `[0, 2^n]`
 * @throws RangeError If there are more than 20 variables, or `vars` misses one of `expr`
 * @throws TypeError If `expr` or `vars` has an invalid type
 * @example
 * ```typescript
 * satisfiabilityCount('a | b'); // 3
 * ```
 */
export function satisfiabilityCount(expr: BooleanExprInput, vars?: readonly string[]): number {
  const { bits } = resolveToBits(expr, vars, 'satisfiabilityCount');
  let total = 0;
  for (let w = 0; w < bits.length; w++) total += popcount32(bits[w] as number);
  return total;
}

/**
 * Assignments that make `expr` true (Wolfram `SatisfiabilityInstances`).
 *
 * Row `r` of the result gives the values of the variables in order. The rows come in the order
 * of `booleanTable`: from `(true, ..., true)` down to `(false, ..., false)`.
 *
 * @param expr - Boolean function (see the file comment)
 * @param vars - Variables, in the order wanted; default is the variables of `expr`
 * @param maxInstances - Largest number of rows (default `1`, as in Wolfram; `'all'` for all)
 * @returns Array of assignments; empty when `expr` is a contradiction
 * @throws RangeError If there are more than 20 variables, `vars` misses a variable of
 *   `expr`, or `maxInstances` is not a non-negative integer
 * @throws TypeError If an argument has an invalid type
 * @example
 * ```typescript
 * satisfiabilityInstances('a ^ b', undefined, 'all'); // [[true, false], [false, true]]
 * ```
 */
export function satisfiabilityInstances(
  expr: BooleanExprInput,
  vars?: readonly string[],
  maxInstances: number | 'all' = 1
): boolean[][] {
  if (maxInstances !== 'all' && typeof maxInstances !== 'number') {
    throw new TypeError("satisfiabilityInstances: maxInstances must be an integer or 'all'");
  }
  const limit = maxInstances === 'all' ? Infinity : maxInstances;
  if (limit !== Infinity && (!Number.isSafeInteger(limit) || limit < 0)) {
    throw new RangeError('satisfiabilityInstances: maxInstances must be a non-negative integer');
  }
  const { vars: names, bits } = resolveToBits(expr, vars, 'satisfiabilityInstances');
  const n = names.length;
  const out: boolean[][] = [];
  for (let m = 2 ** n - 1; m >= 0 && out.length < limit; m--) {
    if ((((bits[m >>> 5] as number) >>> (m & 31)) & 1) === 0) continue;
    out.push(names.map((_, j) => ((m >> (n - 1 - j)) & 1) === 1));
  }
  return out;
}

/**
 * Test whether a Boolean function is unate, that is monotone, in the given literals
 * (Wolfram `UnateQ`).
 *
 * The literal `'a'` asks for a function that never goes from true to false when `a` goes from
 * false to true (positive unate). The literal `'!a'` asks for the opposite direction
 * (negative unate). The test uses the values of the function, not the form of the formula, so
 * `'a | (!a & b)'` is positive unate in `a`.
 *
 * @param expr - Boolean function (see the file comment)
 * @param literals - Literals to test; default is every variable of `expr` as a positive literal
 * @returns `true` if `expr` is unate in every literal
 * @throws RangeError If a literal is malformed, or there are more than 20 variables
 * @throws TypeError If an argument has an invalid type
 * @example
 * ```typescript
 * unateQ('a & !b'); // false
 * unateQ('a & !b', ['a', '!b']); // true
 * ```
 */
export function unateQ(expr: BooleanExprInput, literals?: readonly string[]): boolean {
  const own = booleanVariables(expr);
  const wanted: { name: string; negative: boolean }[] = [];
  if (literals === undefined) {
    for (const name of own) wanted.push({ name, negative: false });
  } else {
    if (!Array.isArray(literals)) {
      throw new TypeError('unateQ: literals must be an array of variable names');
    }
    for (const literal of literals as readonly unknown[]) {
      if (typeof literal !== 'string') {
        throw new TypeError('unateQ: literals must be an array of variable names');
      }
      const match = /^\s*([!~¬]?)\s*([A-Za-z_][A-Za-z0-9_]*)\s*$/.exec(literal);
      if (match === null) throw new RangeError(`unateQ: '${literal}' is not a literal`);
      wanted.push({ name: match[2] as string, negative: match[1] !== '' });
    }
  }
  const { vars, bits } = resolveToBits(expr, own, 'unateQ');
  const n = vars.length;
  const value = (m: number): number => ((bits[m >>> 5] as number) >>> (m & 31)) & 1;
  for (const { name, negative } of wanted) {
    const j = vars.indexOf(name);
    if (j < 0) continue; // A function is constant in a variable that it does not have.
    const step = 1 << (n - 1 - j);
    for (let m = 0; m < 2 ** n; m++) {
      if ((m & step) !== 0) continue;
      const low = value(m);
      const high = value(m | step);
      if (negative ? high > low : low > high) return false;
    }
  }
  return true;
}
