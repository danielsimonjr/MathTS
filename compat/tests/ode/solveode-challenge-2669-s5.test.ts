/**
 * #2669 slice 5 challenge: inputs the solveODE oracle sweep does not cover (Unit time spans
 * and Unit states). Expected values come from the pinned mathjs 15.3.0.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { all, create } from '../../src/index.js';

type Fn = (...args: unknown[]) => unknown;

/** A function of an instance; mathjs 15.3.0's declarations omit `solveODE`. */
function fn(instance: object, name: string): Fn {
  const value: unknown = Reflect.get(instance, name);
  if (typeof value !== 'function') throw new Error(`${name} missing`);
  return (...args: unknown[]): unknown => Reflect.apply(value, instance, args);
}

/** The outcome of each unit case on one instance. */
function solveUnitCases(instance: object): string[] {
  const solveODE = fn(instance, 'solveODE');
  const divide = fn(instance, 'divide');
  const unit = fn(instance, 'unit');
  const decay = (_t: unknown, y: unknown): unknown => divide(y, unit('-2 s'));
  const growth = (_t: unknown, y: unknown): unknown => divide(y, unit('1 s'));
  const span = [unit('0 s'), unit('1 s')];
  const runs: Array<() => unknown> = [
    () => solveODE(growth, span, 1),
    () => solveODE(() => unit('2 m/s'), [unit('0 s'), unit('3 s')], unit('1 m')),
    () => solveODE(decay, span, unit('1 m')),
    () => solveODE(decay, [unit('1 s'), unit('0 s')], unit('1 m'), { method: 'RK23' }),
    () => solveODE(decay, span, [unit('1 m'), unit('2 m')], { maxStep: unit('0.1 s') }),
    () => solveODE(decay, span, unit('1 m'), { firstStep: 1 }),
    () => solveODE(growth, span, [1, 2]),
  ];
  return runs.map((run) => {
    try {
      return JSON.stringify(run());
    } catch (err) {
      return err instanceof Error ? `ERR ${err.message}` : 'ERR';
    }
  });
}

describe('solveODE challenge (#2669 s5)', () => {
  const oracle = solveUnitCases(mathjs.create(mathjs.all));
  const compat = solveUnitCases(create(all));

  it('F1: a Unit time span with a number state throws like mathjs 15.3.0', () => {
    expect(oracle[0]).toBe('ERR Parameter x contains a unit with undefined value');
    expect(compat[0]).toBe(oracle[0]);
  });

  it('unit spans and unit states match mathjs 15.3.0', () => {
    expect(compat).toEqual(oracle);
  });
});
