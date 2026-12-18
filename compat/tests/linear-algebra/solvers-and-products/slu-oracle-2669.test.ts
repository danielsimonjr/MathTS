/**
 * #2669 part 1, slu row: the compat instance, the native `@danielsimonjr/mathts-functions`
 * `slu` and the pinned mathjs 15.3.0.
 *
 * Measured 2026-12-11 over 13 SparseMatrix inputs (square, permutation, -0, 3x3, zero, 1x1,
 * BigNumber, Fraction, Complex, 1e-300 pivot, NaN, wide, tridiagonal) and 8 order/threshold
 * pairs, valid and invalid (104 calls): compat equals mathjs on every value, type and error;
 * native differs on 24: a singular or rectangular matrix throws `NumericError`/`RangeError`
 * where mathjs throws the TypeError of reading `L` of `null`, and Fraction entries are
 * rejected. So the factory in `src/linear-algebra/products.ts` stays (differs by design); it
 * already runs the native CSparse kernels (`csSqr`, `csLu`) on the instance scalars.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { slu as nativeSlu } from '@danielsimonjr/mathts-functions';
import { all, create } from '../../../src/index.js';

type Instance = object;

function call(m: Instance, name: string, ...args: unknown[]): unknown {
  const fn: unknown = Reflect.get(m, name);
  if (typeof fn !== 'function') throw new TypeError(`no function ${name}`);
  return Reflect.apply(fn, m, args);
}

/** Matrices render as storage plus nested values; the `toString` member is dropped. */
function plain(value: unknown): unknown {
  if (value !== null && typeof value === 'object') {
    const toArray: unknown = Reflect.get(value, 'toArray');
    const storage: unknown = Reflect.get(value, 'storage');
    if (typeof toArray === 'function' && typeof storage === 'function') {
      return {
        storage: Reflect.apply(storage, value, []),
        data: plain(Reflect.apply(toArray, value, [])),
      };
    }
    if (!Array.isArray(value) && 'L' in value) {
      return Object.fromEntries(
        Object.entries(value)
          .filter(([k]) => k !== 'toString')
          .map(([k, v]) => [k, plain(v)])
      );
    }
  }
  return Array.isArray(value) ? value.map(plain) : value;
}

function render(run: () => unknown): string {
  try {
    return JSON.stringify(plain(run()), (_key, item: unknown) =>
      Object.is(item, -0)
        ? '-0'
        : typeof item === 'number' && !Number.isFinite(item)
          ? String(item)
          : item
    );
  } catch (err) {
    return err instanceof Error ? `ERR ${err.constructor.name}: ${err.message}` : 'ERR';
  }
}

function inputs(m: Instance): unknown[][] {
  return [
    [
      [1, 2],
      [3, 4],
    ],
    [
      [0, 1],
      [1, 0],
    ],
    [
      [1, -0],
      [2, 3],
    ],
    [
      [4, 0, 1],
      [0, 2, 0],
      [1, 0, 3],
    ],
    [
      [0, 0],
      [0, 0],
    ],
    [[1]],
    [
      [call(m, 'bignumber', 2), 1],
      [1, 3],
    ],
    [
      [call(m, 'fraction', 1, 3), 1],
      [2, 3],
    ],
    [
      [call(m, 'complex', 1, 1), 2],
      [3, 4],
    ],
    [
      [1e-300, 1],
      [1, 1],
    ],
    [
      [NaN, 1],
      [1, 1],
    ],
    [
      [1, 2, 3],
      [4, 5, 6],
    ],
    [
      [2, -1, 0, 0],
      [-1, 2, -1, 0],
      [0, -1, 2, -1],
      [0, 0, -1, 2],
    ],
  ];
}

const ARGS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 1],
  [2, 0.5],
  [3, 0.001],
  [4, 1],
  [1.5, 1],
  [0, -0.1],
  [0, 2],
];

const oracle: Instance = mathjs.create(mathjs.all);
const compat: Instance = create(all);
const COUNT = inputs(oracle).length;

const runOn = (m: Instance, i: number, a: number) => () =>
  call(m, 'slu', call(m, 'sparse', inputs(m)[i]), ARGS[a][0], ARGS[a][1]);

describe('slu matches mathjs 15.3.0 (#2669)', () => {
  it('compat slu over every input and order/threshold pair', () => {
    for (let i = 0; i < COUNT; i++)
      for (let a = 0; a < ARGS.length; a++)
        expect(render(runOn(compat, i, a)), `slu ${i} ${a}`).toBe(render(runOn(oracle, i, a)));
  });
});

describe('native slu differs from mathjs 15.3.0, so the factory stays (#2669)', () => {
  const cases: [string, number, number][] = [
    ['singular matrix error', 4, 0],
    ['NaN pivot error', 10, 1],
    ['rectangular matrix error', 11, 0],
    ['Fraction entries', 7, 0],
  ];
  for (const [label, i, a] of cases) {
    it(label, () => {
      const expected = render(runOn(oracle, i, a));
      const sparse = call(compat, 'sparse', inputs(compat)[i]);
      expect(
        render(() => Reflect.apply(nativeSlu, undefined, [sparse, ARGS[a][0], ARGS[a][1]]))
      ).not.toBe(expected);
      expect(render(runOn(compat, i, a))).toBe(expected);
    });
  }
});
