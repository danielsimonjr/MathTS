/**
 * #2669 part 1, kron/dot row: `kron` and `dot` of the compat instance against the pinned
 * mathjs 15.3.0. Both already run on native kernels (`createKronArrayKernel`,
 * `orderedDenseDot`, `orderedSparseDot` of `@danielsimonjr/mathts-functions`); the factories
 * in `src/linear-algebra/products.ts` only keep the mathjs signatures and dimension errors.
 * Measured 2026-12-11: every pair of 16 operands (vectors, columns, matrices, empty, 3-D,
 * -0, Complex, Fraction, BigNumber, bigint, NaN/Infinity, a scalar) in Array, DenseMatrix and
 * SparseMatrix form gives the same value, type and error as mathjs (6,912 cases with multiply).
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { all, create } from '../../../src/index.js';

type Instance = object;

/** Call a function of an instance by name (the two instances have different static types). */
function call(m: Instance, name: string, ...args: unknown[]): unknown {
  const fn: unknown = Reflect.get(m, name);
  if (typeof fn !== 'function') throw new TypeError(`no function ${name}`);
  return Reflect.apply(fn, m, args);
}

function render(run: () => unknown): string {
  try {
    const value = run();
    const json = JSON.stringify(value, (_key, item: unknown) =>
      Object.is(item, -0) ? '-0' : typeof item === 'bigint' ? `${item}n` : item
    );
    const ctor =
      value !== null && typeof value === 'object' ? value.constructor.name : typeof value;
    return `${json}|${ctor}`;
  } catch (err) {
    return err instanceof Error ? `ERR ${err.constructor.name}: ${err.message}` : 'ERR';
  }
}

function operands(m: Instance): unknown[] {
  return [
    [1, 2, 3],
    [[1], [2], [3]],
    [
      [1, 2],
      [3, 4],
    ],
    [],
    [[]],
    [-0, 0, 1],
    [
      [1, -0],
      [2, 3],
    ],
    [call(m, 'complex', 1, 2), 3, 4],
    [call(m, 'fraction', 1, 3), 2, 1],
    [call(m, 'bignumber', '1.1'), 2, 3],
    [1n, 2n, 3n],
    [[[1, 2]], [[3, 4]]],
    [NaN, Infinity, 1e-300],
    [
      [1, 2, 3],
      [4, 5, 6],
    ],
    [1, 2],
    5,
  ];
}

const FORMS: ReadonlyArray<(m: Instance, value: unknown[]) => unknown> = [
  (_m, value) => value,
  (m, value) => call(m, 'matrix', value),
  (m, value) => call(m, 'sparse', value),
];

function operand(m: Instance, index: number, form: number): unknown {
  const value = operands(m)[index];
  return Array.isArray(value) ? FORMS[form](m, value) : value;
}

const oracle: Instance = mathjs.create(mathjs.all);
const compat: Instance = create(all);
const COUNT = operands(oracle).length;

describe('kron and dot match mathjs 15.3.0 (#2669)', () => {
  for (const name of ['kron', 'dot'] as const) {
    it(`${name} over every operand pair and storage form`, () => {
      for (let i = 0; i < COUNT; i++)
        for (let j = 0; j < COUNT; j++)
          for (let a = 0; a < FORMS.length; a++)
            for (let b = 0; b < FORMS.length; b++) {
              const run = (m: Instance) => () => call(m, name, operand(m, i, a), operand(m, j, b));
              expect(render(run(compat)), `${name} ${i} ${j} ${a} ${b}`).toBe(render(run(oracle)));
            }
    });
  }
});
