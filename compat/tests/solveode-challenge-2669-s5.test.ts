/**
 * #2669 slice 5 challenge: inputs the solveODE oracle sweep does not cover.
 * Expected values come from the pinned mathjs 15.3.0.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { all, create } from '../src/index.js';

function outcome(run: () => unknown): string {
  try {
    run();
    return 'ok';
  } catch (err) {
    return err instanceof Error ? `ERR ${err.message}` : 'ERR';
  }
}

describe('solveODE challenge (#2669 s5)', () => {
  it('F1: a Unit time span throws like mathjs 15.3.0', () => {
    const oracle = mathjs.create(mathjs.all);
    const compat = create(all);
    const run = (m: typeof oracle | typeof compat) => () =>
      m.solveODE(
        (_t: unknown, y: unknown) => m.divide(y, m.unit('1 s')),
        [m.unit('0 s'), m.unit('1 s')],
        1
      );
    const expected = outcome(run(oracle));
    expect(expected).toBe('ERR Parameter x contains a unit with undefined value');
    expect(outcome(run(compat))).toBe(expected);
  });
});
