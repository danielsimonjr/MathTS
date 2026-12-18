/**
 * #2669 part 1, multiply row: the dense number product of the compat instance now runs on the
 * native `backendManager.multiply` (`src/linear-algebra/native-multiply.ts`). Each case is
 * compared with the pinned mathjs 15.3.0 bit for bit (`Object.is`, so `-0` counts), with the
 * native JS kernel and again after `backendManager.initialize()` (WASM above 13,824 flops).
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { backendManager } from '@danielsimonjr/mathts-matrix';
import { all, create } from '../../../src/index.js';

const compat = create(all);
const ref = mathjs.create(mathjs.all);

function mul(m: object, a: unknown, b: unknown): unknown {
  const fn: unknown = Reflect.get(m, 'multiply');
  if (typeof fn !== 'function') throw new TypeError('no multiply');
  return Reflect.apply(fn, m, [a, b]);
}

function mat(m: object, data: unknown, datatype?: string): unknown {
  const fn: unknown = Reflect.get(m, 'matrix');
  if (typeof fn !== 'function') throw new TypeError('no matrix');
  return datatype === undefined
    ? Reflect.apply(fn, m, [data])
    : Reflect.apply(fn, m, [data, 'dense', datatype]);
}

/** Nested values with `-0` and NaN made visible, plus the declared datatype. */
function render(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(render);
  if (typeof value === 'number') return Object.is(value, -0) ? '-0' : String(value);
  if (value !== null && typeof value === 'object') {
    const toArray: unknown = Reflect.get(value, 'toArray');
    if (typeof toArray === 'function') {
      return {
        data: render(Reflect.apply(toArray, value, [])),
        dt: Reflect.get(value, '_datatype'),
      };
    }
  }
  return String(value);
}

function outcome(f: () => unknown): unknown {
  try {
    return render(f());
  } catch (e) {
    return e instanceof Error ? `${e.constructor.name}: ${e.message}` : String(e);
  }
}

/** Deterministic generator (mulberry32) so a failure reproduces. */
function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomMatrix(r: () => number, rows: number, cols: number): number[][] {
  const pick = (): number => {
    const u = r();
    if (u < 0.1) return 0;
    if (u < 0.15) return -0;
    if (u < 0.2) return -1;
    if (u < 0.22) return 1e-300;
    return (r() - 0.5) * 10 ** Math.floor(r() * 20 - 10);
  };
  return Array.from({ length: rows }, () => Array.from({ length: cols }, pick));
}

const EDGE: Array<[string, unknown, unknown]> = [
  ['-0 from 0 * -1', [[0]], [[-1]]],
  ['-0 sum', [[0, -0]], [[-1], [5]]],
  ['+0 from cancel', [[1, -1]], [[1], [1]]],
  ['NaN', [[NaN, 1]], [[1], [2]]],
  ['Infinity', [[Infinity, 1]], [[0], [2]]],
  ['Inf - Inf', [[Infinity, Infinity]], [[1], [-1]]],
  ['underflow -0', [[1e-200]], [[-1e-200]]],
  ['1x1', [[3]], [[4]]],
  ['row x column', [[1, 2, 3]], [[4], [5], [6]]],
  ['column x row', [[1], [2]], [[3, 4]]],
  ['mixed entry', [[1, 'a']], [[1], [2]]],
  ['dimension mismatch', [[1, 2]], [[1, 2]]],
  ['empty inner', [[]], [[]]],
  ['0 x 2 times 2 x 0', [], [[], []]],
];

describe('compat multiply dense numbers on native backendManager (#2669)', () => {
  for (const [label, a, b] of EDGE) {
    it(`${label}: arrays and matrices equal mathjs`, () => {
      expect(outcome(() => mul(compat, a, b))).toEqual(outcome(() => mul(ref, a, b)));
      expect(outcome(() => mul(compat, mat(compat, a), mat(compat, b)))).toEqual(
        outcome(() => mul(ref, mat(ref, a), mat(ref, b)))
      );
    });
  }

  it('declared number datatype is kept as mathjs keeps it', () => {
    const a = [
      [1, 2],
      [3, -0],
    ];
    const b = [
      [0, -1],
      [2, 0],
    ];
    expect(outcome(() => mul(compat, mat(compat, a, 'number'), mat(compat, b, 'number')))).toEqual(
      outcome(() => mul(ref, mat(ref, a, 'number'), mat(ref, b, 'number')))
    );
    expect(outcome(() => mul(compat, mat(compat, a, 'number'), mat(compat, b)))).toEqual(
      outcome(() => mul(ref, mat(ref, a, 'number'), mat(ref, b)))
    );
  });

  function sweep(seed: number): void {
    const r = rng(seed);
    for (let t = 0; t < 60; t++) {
      const n = 1 + Math.floor(r() * 30);
      const p = 1 + Math.floor(r() * 30);
      const m = 1 + Math.floor(r() * 30);
      const a = randomMatrix(r, n, p);
      const b = randomMatrix(r, p, m);
      expect(outcome(() => mul(compat, a, b))).toEqual(outcome(() => mul(ref, a, b)));
    }
  }

  it('random sweep, native JS kernel', () => {
    sweep(2669);
  });

  it('random sweep after backendManager.initialize() (WASM)', async () => {
    await backendManager.initialize();
    sweep(1855);
  });
});
