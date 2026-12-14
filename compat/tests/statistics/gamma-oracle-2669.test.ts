/**
 * #2669 part 1, gamma row: `gamma` of the compat instance against the pinned mathjs 15.3.0.
 *
 * Each case runs on a mathjs instance (the oracle) and on a compat instance, and the two
 * outcomes must render to the same string: the value with its constructor name, or the
 * error class and message. The cases pin the three paths that `compat/src/statistics/gamma.ts` keeps
 * from mathjs (real reflection, the BigNumber factorial product, n - 1 rounded to the
 * precision) and the delegated native kernels around them.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { all, create } from '../../src/index.js';

type Instance = { gamma(value: unknown): unknown; bignumber(value: string): unknown };

function render(run: () => unknown): string {
  try {
    const value = run();
    if (Object.is(value, -0)) return '-0';
    const ctor =
      value !== null && typeof value === 'object' ? value.constructor.name : typeof value;
    return `${String(value)}|${ctor}`;
  } catch (err) {
    return err instanceof Error ? `ERR ${err.constructor.name}: ${err.message}` : 'ERR';
  }
}

function instances(precision?: number): [Instance, Instance] {
  const config = precision === undefined ? {} : { precision };
  return [mathjs.create(mathjs.all, config), create(all, config)];
}

describe('gamma matches mathjs 15.3.0 (#2669)', () => {
  it('numbers, including the reflection below 0.5', () => {
    const [oracle, compat] = instances();
    const values = [0, -0, 1, 0.5, -0.5, -1, -3.3, 3.3, -7.77, -0.1, 0.4999, 20, 85.5, 171, 172];
    for (let k = -400; k <= 400; k++) values.push(k / 37);
    values.push(NaN, Infinity, -Infinity, 1e-300, -1e-300);
    for (const x of values) {
      expect(
        render(() => compat.gamma(x)),
        String(x)
      ).toBe(render(() => oracle.gamma(x)));
    }
  });

  it('BigNumber integers at several precisions, and the integer gate', () => {
    for (const precision of [1, 2, 5, 20, 64, 100]) {
      const [oracle, compat] = instances(precision);
      const inputs = ['-3', '0', '-0', '0.5', '-2.5', 'NaN', 'Infinity', '-Infinity', '1e3'];
      for (let n = 1; n <= 260; n++) inputs.push(String(n));
      for (const s of inputs) {
        expect(
          render(() => compat.gamma(compat.bignumber(s))),
          `${precision} ${s}`
        ).toBe(render(() => oracle.gamma(oracle.bignumber(s))));
      }
    }
  });
});
