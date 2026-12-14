/**
 * #2669 part 1, lup/qr row: the compat instance, the native `@danielsimonjr/mathts-functions`
 * `lup`/`qr` and the pinned mathjs 15.3.0.
 *
 * Measured 2026-12-11 over 16 inputs (square, permutation, -0, wide, tall, 1x1, empty, NaN,
 * zero, Fraction, BigNumber, Complex, 1e-300 pivot, symmetric, vector, 3-D) in Array,
 * DenseMatrix and SparseMatrix form (96 calls): compat equals mathjs on every value, type and
 * error; native differs on 37 (beyond the JSON type key): `qr` accepts SparseMatrix where
 * mathjs throws, accepts empty and Fraction input, drops a -0 imaginary part, and `lup` rejects
 * Fraction, accepts an empty matrix and words dimension errors differently. So the ports in
 * `src/linear-algebra/lup.ts` and `qr.ts` stay (differs by design); this file pins the compat
 * agreement and the native differences.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { lup as nativeLup, qr as nativeQr } from '@danielsimonjr/mathts-functions';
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
    if (!Array.isArray(value) && ('L' in value || 'Q' in value)) {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v)]));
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

function inputs(m: Instance): unknown[] {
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
      [1, 2, 3],
      [4, 5, 6],
    ],
    [
      [1, 2],
      [3, 4],
      [5, 6],
    ],
    [[1]],
    [],
    [
      [NaN, 1],
      [1, 1],
    ],
    [
      [0, 0],
      [0, 0],
    ],
    [
      [call(m, 'fraction', 1, 3), 1],
      [2, 3],
    ],
    [
      [call(m, 'bignumber', 2), 1],
      [1, 3],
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
      [2, 1],
      [1, 2],
    ],
    [1, 2],
    [[[1]]],
  ];
}

const FORMS: ReadonlyArray<(m: Instance, value: unknown) => unknown> = [
  (_m, value) => value,
  (m, value) => call(m, 'matrix', value),
  (m, value) => call(m, 'sparse', value),
];

const oracle: Instance = mathjs.create(mathjs.all);
const compat: Instance = create(all);
const COUNT = inputs(oracle).length;

describe('lup and qr match mathjs 15.3.0 (#2669)', () => {
  for (const name of ['lup', 'qr'] as const) {
    it(`compat ${name} over every input and storage form`, () => {
      for (let i = 0; i < COUNT; i++)
        for (let f = 0; f < FORMS.length; f++) {
          const run = (m: Instance) => () => call(m, name, FORMS[f](m, inputs(m)[i]));
          expect(render(run(compat)), `${name} ${i} ${f}`).toBe(render(run(oracle)));
        }
    });
  }
});

describe('native lup and qr differ from mathjs 15.3.0, so the ports stay (#2669)', () => {
  const NATIVE: Record<'lup' | 'qr', (a: unknown) => unknown> = {
    lup: (a) => Reflect.apply(nativeLup, undefined, [a]),
    qr: (a) => Reflect.apply(nativeQr, undefined, [a]),
  };
  const cases: [string, 'lup' | 'qr', number, number][] = [
    ['lup empty matrix', 'lup', 6, 0],
    ['lup Fraction entries', 'lup', 9, 0],
    ['lup vector error text', 'lup', 14, 0],
    ['qr SparseMatrix input', 'qr', 0, 2],
    ['qr empty matrix', 'qr', 6, 0],
    ['qr Fraction entries', 'qr', 9, 0],
    ['qr Complex -0 imaginary part', 'qr', 11, 0],
  ];
  for (const [label, name, i, f] of cases) {
    it(label, () => {
      const expected = render(() => call(oracle, name, FORMS[f](oracle, inputs(oracle)[i])));
      expect(render(() => NATIVE[name](FORMS[f](compat, inputs(compat)[i])))).not.toBe(expected);
      expect(render(() => call(compat, name, FORMS[f](compat, inputs(compat)[i])))).toBe(expected);
    });
  }
});
