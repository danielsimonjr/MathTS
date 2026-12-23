/**
 * Lists of points with their objective values and constraint violations.
 *
 * @packageDocumentation
 */

import type { NestedNumbers } from './array-indexing.js';
import type { OptimPoint } from './optim-expression.js';

/** One entry of {@link OptimizationValues}. */
export interface OptimizationValue {
  /** Value of each variable. */
  point: OptimPoint;
  /** Objective value: a number, an array, or a record for named objectives; absent without one. */
  objective?: NestedNumbers | Record<string, NestedNumbers>;
  /** Violation of each named constraint. */
  infeasibility: Record<string, NestedNumbers>;
}

/**
 * Points of a problem with their objective values and constraint violations. `optimvalues`
 * creates it; a multiobjective solution and a start population also have this form.
 */
export class OptimizationValues implements Iterable<OptimizationValue> {
  private readonly entries: readonly OptimizationValue[];

  /**
   * Create the list. Use `optimvalues` instead.
   *
   * @param entries - One entry per point.
   */
  constructor(entries: readonly OptimizationValue[]) {
    this.entries = entries.slice();
  }

  /** Number of points. */
  get length(): number {
    return this.entries.length;
  }

  /** The points. */
  get points(): OptimPoint[] {
    return this.entries.map((e) => e.point);
  }

  /** Values of one variable over all points. */
  valuesOf(name: string): NestedNumbers[] {
    return this.entries.map((e) => {
      if (!Object.hasOwn(e.point, name)) {
        throw new RangeError(`OptimizationValues.valuesOf: no variable is named "${name}"`);
      }
      return e.point[name];
    });
  }

  /** The entry at a zero-based position. */
  at(index: number): OptimizationValue {
    const e = this.entries[index];
    if (!e) throw new RangeError(`OptimizationValues.at: index ${index} is out of range`);
    return e;
  }

  /** Iterate over the entries. */
  [Symbol.iterator](): Iterator<OptimizationValue> {
    return this.entries[Symbol.iterator]();
  }
}
