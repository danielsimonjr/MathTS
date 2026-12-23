/**
 * The value of a Mathcad range variable: `i := 1..5`, `t := 0, 0.1..1`.
 *
 * A range variable is not a vector. An expression that uses it is evaluated once per value, so
 * `x[i] := i^2` fills a vector and `i^2` alone gives a table. To get the values as a vector, write
 * `a:b` or `a:step:b`.
 *
 * @packageDocumentation
 */

import { MAX_WORKSHEET_ITERATIONS } from '../sandbox/limits.js';

type MathFunction = (...args: unknown[]) => unknown;

/** Relative slack for the last value, so `0, 0.1..1` ends at 1 although 10 * 0.1 is inexact. */
const END_SLACK = 1e-9;

/** Read a function of the math namespace that a range of quantities needs. */
function mathFunction(math: Record<string, unknown>, name: string): MathFunction {
  const fn = Object.hasOwn(math, name) ? math[name] : undefined;
  if (typeof fn !== 'function') {
    throw new TypeError(`a range of quantities needs the function "${name}"`);
  }
  return fn as MathFunction;
}

/** Number of steps of `step` from `start` that stay within `span`, both in the same unit. */
function stepCount(span: number, step: number): number {
  if (Number.isNaN(span) || Number.isNaN(step)) {
    throw new TypeError('a range needs numbers for its start, next value and end');
  }
  if (!Number.isFinite(span) || !Number.isFinite(step)) {
    throw new RangeError('the start, next value and end of a range must be finite');
  }
  if (span === 0) return 0;
  if (step === 0) throw new RangeError('the first two values of a range must differ');
  const steps = span / step;
  if (steps < 0) {
    throw new RangeError('the second value of a range must lie between its start and its end');
  }
  return Math.floor(steps * (1 + END_SLACK) + END_SLACK);
}

/** A range variable: a start, a step and the number of values. */
export class RangeVariable {
  /** How many values the range has. */
  readonly length: number;
  readonly #at: (i: number) => unknown;

  /**
   * Create the range of the values from `start` to `end`.
   *
   * @param start - First value: a number or a quantity
   * @param end - Last value; the range stops at the last step that does not pass it
   * @param next - Second value. Without it the step is 1, or -1 when `end` is below `start`
   * @param math - The namespace for the arithmetic of values that are not plain numbers
   */
  constructor(start: unknown, end: unknown, next: unknown, math: Record<string, unknown>) {
    if (typeof start === 'number' && typeof end === 'number') {
      if (next !== undefined && typeof next !== 'number') {
        throw new TypeError('the second value of a range must be a number, like its start');
      }
      const step = next === undefined ? (end < start ? -1 : 1) : next - start;
      this.length = stepCount(end - start, step) + 1;
      this.#at = (i) => start + i * step;
    } else {
      const [subtract, divide, add, multiply] = ['subtract', 'divide', 'add', 'multiply'].map(
        (name) => mathFunction(math, name)
      ) as [MathFunction, MathFunction, MathFunction, MathFunction];
      const span = subtract(end, start);
      let step: unknown;
      let steps: number;
      if (next === undefined) {
        // One unit of a quantity is ambiguous (`1 m..2 km`), so only a plain value has a step of 1.
        const count = Number(span);
        if ((span as { isUnit?: unknown } | null)?.isUnit === true || Number.isNaN(count)) {
          throw new TypeError(
            'a range of quantities needs its second value: write a, b..c instead of a..c'
          );
        }
        step = count < 0 ? -1 : 1;
        steps = stepCount(count, step as number);
      } else {
        step = subtract(next, start);
        steps = stepCount(Number(divide(span, step)), 1);
      }
      this.length = steps + 1;
      this.#at = (i) => (i === 0 ? start : add(start, multiply(i, step)));
    }
    if (this.length > MAX_WORKSHEET_ITERATIONS) {
      throw new RangeError(
        `a range has at most ${MAX_WORKSHEET_ITERATIONS} values, not ${this.length}`
      );
    }
  }

  /** The value at position `i`, counted from 0. */
  at(i: number): unknown {
    return this.#at(i);
  }

  /** All values, in order. */
  values(): unknown[] {
    return Array.from({ length: this.length }, (_, i) => this.#at(i));
  }

  /** The text of the range: its first value, its second value and its last value. */
  toString(): string {
    const last = String(this.at(this.length - 1));
    return this.length > 2
      ? `${String(this.at(0))}, ${String(this.at(1))}..${last}`
      : `${String(this.at(0))}..${last}`;
  }

  /** Arithmetic on the variable itself is an error: only its values take part in arithmetic. */
  valueOf(): never {
    throw new TypeError(
      'a range variable has no single value here; index the result (y[i] := ...) or use a:b'
    );
  }
}
