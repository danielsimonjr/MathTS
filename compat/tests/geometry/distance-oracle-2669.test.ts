/**
 * #2669 part 1, geometry row: `distance` of the compat instance, of the native
 * `@danielsimonjr/mathts-functions` kernel and of the pinned mathjs 15.3.0.
 *
 * mathjs 15.3.0 has two geometry functions; `intersect` is pinned in
 * `intersect-oracle-2669.test.ts`. Measured 2026-12-12 for `distance` over 2D/3D points,
 * point-to-line, point-to-plane, pairwise lists, object forms, -0, NaN, Infinity, 1e±200
 * coordinates and every shape/arity error: native gives the same value and error as
 * mathjs except
 * - 1e200 / 1e-200 coordinates: mathjs squares in a plain loop (`Infinity`, `0`), native
 *   scales its sum of squares (`1.414e200`, `1.414e-200`);
 * - an infinite and a NaN coordinate: mathjs gives `NaN`, native the IEEE `hypot` rule
 *   (`Infinity`);
 * - a string argument: mathjs labels it `identifier | string`;
 * - BigNumber coordinates and Matrix points: native rejects arguments built by another
 *   instance's classes, mathjs computes them.
 * So the port in `src/geometry/mathjs-geometry-parity.ts` stays (differs by design); this file pins
 * the agreement, every difference, and compat's equality with mathjs.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { distance as nativeDistance } from '@danielsimonjr/mathts-functions';
import { all, create } from '../../src/index.js';

interface Instance {
  bignumber: (x: number) => unknown;
  matrix: (x: unknown, format?: string) => unknown;
  fraction: (n: number, d: number) => unknown;
  distance: (...args: unknown[]) => unknown;
}

function isInstance(x: unknown): x is Instance {
  return typeof x === 'object' && x !== null && 'distance' in x && 'bignumber' in x;
}

function render(run: () => unknown): string {
  try {
    const value = run();
    const json = JSON.stringify(value, (_key, item: unknown) =>
      Object.is(item, -0)
        ? '-0'
        : typeof item === 'number' && !Number.isFinite(item)
          ? String(item)
          : item
    );
    const ctor =
      value !== null && typeof value === 'object' ? value.constructor.name : typeof value;
    return `${json}|${ctor}`;
  } catch (err) {
    return err instanceof Error ? `ERR ${err.constructor.name}: ${err.message}` : 'ERR';
  }
}

const oracleRaw: unknown = mathjs.create(mathjs.all);
const compatRaw: unknown = create(all);
if (!isInstance(oracleRaw) || !isInstance(compatRaw)) throw new TypeError('no instance');
const oracle = oracleRaw;
const compat = compatRaw;

function callNative(args: unknown[]): unknown {
  return Reflect.apply(nativeDistance, undefined, args);
}

const SAME_CASES: unknown[][] = [
  [
    [0, 0],
    [3, 4],
  ],
  [
    [1, 2, 3],
    [4, 6, 8],
  ],
  [
    [-0, 0],
    [0, -0],
  ],
  [
    [NaN, 0],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 2],
    [3, 4],
  ],
  [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  [
    [1, 2],
    [3, 4, 5],
  ],
  [[1], [2]],
  [
    [1, 2, 3, 4],
    [1, 2, 3, 4],
  ],
  [
    [
      [0, 0],
      [3, 4],
    ],
  ],
  [
    [
      [0, 0],
      [3, 4],
      [6, 8],
    ],
  ],
  [
    { pointOneX: 0, pointOneY: 0 },
    { pointTwoX: 3, pointTwoY: 4 },
  ],
  [
    { pointOneX: 0, pointOneY: 0, pointOneZ: 0 },
    { pointTwoX: 3, pointTwoY: 4, pointTwoZ: 12 },
  ],
  [
    { pointX: 0, pointY: 0, pointZ: 0 },
    { x0: 1, y0: 1, z0: 1, a: 1, b: 2, c: 3 },
  ],
  [
    { pointX: 0, pointY: 0 },
    { lineOneX: 1, lineOneY: 1, lineTwoX: 2, lineTwoY: 3 },
  ],
  [
    [1, 1, 1],
    [0, 0, 0],
    [1, 2, 3],
    [4, 5, 6],
  ],
  [
    [0, 0],
    [0, 0],
    [0, 0],
  ],
  [[1, 2], [3, 4], [1]],
  [
    [1, 2, 3],
    [1, 2, 3],
    [4, 5, 6],
  ],
  [[0, 0]],
  [[1, 2]],
  [],
];

const NATIVE_DIFF_CASES: { args: unknown[]; mathjs: string; native: string }[] = [
  {
    args: [
      [1e200, 0],
      [0, 1e200],
    ],
    mathjs: '"Infinity"|number',
    native: '1.414213562373095e+200|number',
  },
  {
    args: [
      [1e-200, 0],
      [0, 1e-200],
    ],
    mathjs: '0|number',
    native: '1.414213562373095e-200|number',
  },
  {
    args: [
      [Infinity, 0],
      [0, NaN],
    ],
    mathjs: '"NaN"|number',
    native: '"Infinity"|number',
  },
  {
    args: ['a', 'b'],
    mathjs:
      'ERR TypeError: Unexpected type of argument in function distance (expected: Array or Object or Matrix, actual: identifier | string, index: 0)',
    native:
      'ERR TypeError: Unexpected type of argument in function distance (expected: Array or Object or Matrix, actual: string, index: 0)',
  },
];

describe('distance vs mathjs 15.3.0 (#2669 geometry row)', () => {
  it.each(SAME_CASES.map((args, i) => [i, args] as const))(
    'native, compat and mathjs agree on case %i',
    (_i, args) => {
      const expected = render(() => oracle.distance(...args));
      expect(render(() => callNative(args))).toBe(expected);
      expect(render(() => compat.distance(...args))).toBe(expected);
    }
  );

  it.each(NATIVE_DIFF_CASES.map((c, i) => [i, c] as const))(
    'native differs by design on case %i; compat keeps the mathjs result',
    (_i, c) => {
      expect(render(() => oracle.distance(...c.args))).toBe(c.mathjs);
      expect(render(() => callNative(c.args))).toBe(c.native);
      expect(render(() => compat.distance(...c.args))).toBe(c.mathjs);
    }
  );

  it('compat equals mathjs on BigNumber, Fraction and Matrix arguments of its own instance', () => {
    const build = (m: Instance): unknown[][] => [
      [
        [m.bignumber(0), m.bignumber(0)],
        [m.bignumber(3), m.bignumber(4)],
      ],
      [
        [m.bignumber(1), m.bignumber(1)],
        [m.bignumber(0), m.bignumber(0)],
        [m.bignumber(1), m.bignumber(2)],
      ],
      [
        [0, m.bignumber(0)],
        [3, 4],
      ],
      [
        [m.fraction(1, 2), 0],
        [0, 1],
      ],
      [m.matrix([0, 0]), m.matrix([3, 4])],
      [m.matrix([0, 0], 'sparse'), m.matrix([3, 4], 'sparse')],
      [
        m.matrix([
          [0, 0],
          [3, 4],
        ]),
      ],
      [m.matrix([0, 0]), m.matrix([1, 0]), m.matrix([0, 1])],
    ];
    const fromOracle = build(oracle);
    const fromCompat = build(compat);
    fromOracle.forEach((args, i) => {
      expect(render(() => compat.distance(...fromCompat[i]))).toBe(
        render(() => oracle.distance(...args))
      );
    });
    expect(render(() => oracle.distance(...fromOracle[0]))).toBe(
      '{"mathjs":"BigNumber","value":"5"}|Decimal'
    );
  });
});
