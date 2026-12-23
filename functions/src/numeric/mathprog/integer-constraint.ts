/**
 * Extended integer constraints for `intlinprog`.
 *
 * @packageDocumentation
 */

import { assertKnownOptions } from '../optimize/validation.js';

/** Variable groups of {@link integerConstraint}; every index is zero-based. */
export interface IntegerConstraintFields {
  /** Integer variables. */
  integer?: readonly number[];
  /** Semicontinuous variables: 0, or any value within the bounds. */
  semiContinuous?: readonly number[];
  /** Semi-integer variables: 0, or an integer within the bounds. */
  semiInteger?: readonly number[];
}

/** Integer, semicontinuous and semi-integer variables of a program. */
export class IntegerConstraint {
  /** Integer variables. */
  readonly integer: readonly number[];
  /** Semicontinuous variables. */
  readonly semiContinuous: readonly number[];
  /** Semi-integer variables. */
  readonly semiInteger: readonly number[];

  /**
   * Create the constraint.
   *
   * @param fields - Index lists; an index may appear in one list only.
   */
  constructor(fields: IntegerConstraintFields = {}) {
    const fn = 'integerConstraint';
    assertKnownOptions(fn, fields, new Set(['integer', 'semiContinuous', 'semiInteger']));
    const read = (v: readonly number[] | undefined, name: string): number[] => {
      if (v === undefined) return [];
      if (!Array.isArray(v)) throw new TypeError(`${fn}: ${name} must be an array of indices`);
      return v.map((j: number) => {
        if (!Number.isInteger(j) || j < 0) {
          throw new RangeError(`${fn}: ${name} holds the invalid index ${String(j)}`);
        }
        return j;
      });
    };
    this.integer = read(fields.integer, 'integer');
    this.semiContinuous = read(fields.semiContinuous, 'semiContinuous');
    this.semiInteger = read(fields.semiInteger, 'semiInteger');
    const all = [...this.integer, ...this.semiContinuous, ...this.semiInteger];
    if (new Set(all).size !== all.length) {
      throw new RangeError(`${fn}: an index appears twice`);
    }
  }
}

/**
 * Create integer constraints with semicontinuous and semi-integer variables, for the `intcon`
 * argument of `intlinprog`, as MATLAB `integerConstraint`.
 *
 * @param fields - Zero-based index lists.
 * @returns The constraint object.
 * @example
 * // x is 0 or between 2 and 5; x ≥ 1 leaves the second case
 * intlinprog([1], integerConstraint({ semiContinuous: [0] }), { A: [[-1]], b: [-1], lb: [2], ub: [5] }).x; // [2]
 */
export function integerConstraint(fields: IntegerConstraintFields = {}): IntegerConstraint {
  return new IntegerConstraint(fields);
}
