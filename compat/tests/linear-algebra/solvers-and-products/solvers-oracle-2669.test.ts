/**
 * #2669 part 1, lsolve/usolve/lsolveAll/usolveAll/lusolve row: the compat instance, the
 * native `@danielsimonjr/mathts-functions` solvers and the pinned mathjs 15.3.0.
 *
 * Measured 2026-12-11 over 14 coefficient matrices (lower/upper/singular/-0/non-square/
 * Fraction/BigNumber/Complex/1x1/empty/3x3/NaN/1e-300 pivot) x 12 right-hand sides in Array,
 * DenseMatrix and SparseMatrix form (7,560 calls): compat equals mathjs on every value, type
 * and error; native differs on 2,328 of them (beyond the matrix class): a 1e-300 pivot counts
 * as singular, `lusolve` returns -0, rejects NaN, throws `NumericError` for a singular system
 * with a zero right-hand side that mathjs solves, and words square/dimension errors
 * differently. So the port in `src/linear-algebra/solve.ts` stays (differs by design); this
 * file pins the compat agreement and the native differences.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import {
  lsolveAll as nativeLsolveAll,
  lusolve as nativeLusolve,
} from '@danielsimonjr/mathts-functions';
import { all, create } from '../../../src/index.js';

type Instance = object;

function call(m: Instance, name: string, ...args: unknown[]): unknown {
  const fn: unknown = Reflect.get(m, name);
  if (typeof fn !== 'function') throw new TypeError(`no function ${name}`);
  return Reflect.apply(fn, m, args);
}

/** Matrices render as storage plus nested values, so the matrix class is not compared. */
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
  }
  return Array.isArray(value) ? value.map(plain) : value;
}

function render(run: () => unknown): string {
  try {
    const value = run();
    return JSON.stringify(plain(value), (_key, item: unknown) =>
      Object.is(item, -0)
        ? '-0'
        : typeof item === 'number' && !Number.isFinite(item)
          ? String(item)
          : typeof item === 'bigint'
            ? `${item}n`
            : item
    );
  } catch (err) {
    return err instanceof Error ? `ERR ${err.constructor.name}: ${err.message}` : 'ERR';
  }
}

function matrices(m: Instance): unknown[][] {
  return [
    [
      [1, 0],
      [2, 3],
    ],
    [
      [2, 1],
      [0, 4],
    ],
    [
      [1, 0],
      [0, 0],
    ],
    [
      [0, 0],
      [1, 1],
    ],
    [
      [1, -0],
      [2, 3],
    ],
    [
      [1, 2, 3],
      [4, 5, 6],
    ],
    [
      [call(m, 'fraction', 1, 3), 0],
      [1, 2],
    ],
    [
      [call(m, 'bignumber', '1.1'), 0],
      [1, 2],
    ],
    [
      [call(m, 'complex', 1, 1), 0],
      [1, 2],
    ],
    [[1]],
    [],
    [
      [1, 0, 0],
      [2, 3, 0],
      [4, 5, 6],
    ],
    [
      [NaN, 0],
      [1, 1],
    ],
    [
      [1e-300, 0],
      [1, 1],
    ],
  ];
}

function rightSides(m: Instance): unknown[] {
  return [
    [1, 2],
    [[1], [2]],
    [0, 0],
    [-0, 1],
    [1, 2, 3],
    [
      [1, 2],
      [3, 4],
    ],
    [call(m, 'fraction', 1, 2), 1],
    [call(m, 'bignumber', 2), 1],
    [1n, 2n],
    5,
    [[[1]]],
    [call(m, 'complex', 0, 1), 1],
  ];
}

const FORMS: ReadonlyArray<(m: Instance, value: unknown[]) => unknown> = [
  (_m, value) => value,
  (m, value) => call(m, 'matrix', value),
  (m, value) => call(m, 'sparse', value),
];

function form(m: Instance, value: unknown, index: number): unknown {
  return Array.isArray(value) ? FORMS[index](m, value) : value;
}

const oracle: Instance = mathjs.create(mathjs.all);
const compat: Instance = create(all);
const MATRICES = matrices(oracle).length;
const RIGHT_SIDES = rightSides(oracle).length;

describe('triangular and LU solvers match mathjs 15.3.0 (#2669)', () => {
  for (const name of ['lsolve', 'usolve', 'lsolveAll', 'usolveAll', 'lusolve'] as const) {
    it(`compat ${name} over every matrix, right side and storage form`, () => {
      for (let i = 0; i < MATRICES; i++)
        for (let j = 0; j < RIGHT_SIDES; j++)
          for (let a = 0; a < FORMS.length; a++)
            for (let b = 0; b < FORMS.length; b++) {
              const run = (m: Instance) => () =>
                call(m, name, form(m, matrices(m)[i], a), form(m, rightSides(m)[j], b));
              expect(render(run(compat)), `${name} ${i} ${j} ${a} ${b}`).toBe(render(run(oracle)));
            }
    });
  }
});

describe('native solvers differ from mathjs 15.3.0, so the port stays (#2669)', () => {
  const NATIVE: Record<'lusolve' | 'lsolveAll', (...args: unknown[]) => unknown> = {
    lusolve: (a, b) => Reflect.apply(nativeLusolve, undefined, [a, b]),
    lsolveAll: (a, b) => Reflect.apply(nativeLsolveAll, undefined, [a, b]),
  };
  const cases: [string, 'lusolve' | 'lsolveAll', unknown[][], unknown[]][] = [
    [
      'lusolve returns -0',
      'lusolve',
      [
        [1, 0],
        [2, 3],
      ],
      [1, 2],
    ],
    [
      'lusolve singular matrix with a zero right side',
      'lusolve',
      [
        [1, 0],
        [0, 0],
      ],
      [0, 0],
    ],
    [
      'lusolve NaN entry',
      'lusolve',
      [
        [NaN, 0],
        [1, 1],
      ],
      [1, 2],
    ],
    [
      'lusolve non-square error text',
      'lusolve',
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
      [1, 2],
    ],
    [
      'lsolveAll 1e-300 pivot',
      'lsolveAll',
      [
        [1e-300, 0],
        [1, 1],
      ],
      [1, 2],
    ],
  ];
  for (const [label, name, a, b] of cases) {
    it(label, () => {
      const expected = render(() => call(oracle, name, a, b));
      expect(render(() => NATIVE[name](a, b))).not.toBe(expected);
      expect(render(() => call(compat, name, a, b))).toBe(expected);
    });
  }
});
