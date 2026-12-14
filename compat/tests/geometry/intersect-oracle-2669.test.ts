/**
 * #2669 part 1, geometry row: `intersect` of the compat instance, of the native
 * `@danielsimonjr/mathts-functions` kernel and of the pinned mathjs 15.3.0.
 *
 * mathjs 15.3.0 has two geometry functions, `distance` and `intersect`. `distance` differs
 * by design (native scales its sum of squares). Measured 2026-12-11 for `intersect`: over
 * 2D/3D lines and line/plane pairs (crossing, parallel, coincident, skew, degenerate, -0,
 * NaN, 1e200 coordinates, shape errors) native gives the same value and error as mathjs,
 * and BigNumber and DenseMatrix arguments of crossing lines agree too. Native differs:
 * - a line parallel to a plane: mathjs divides by zero (`[NaN, ...]`, a Fraction
 *   `Division by Zero`), native returns `null` or the line's own two points;
 * - Fraction arguments: native throws `a.multiply is not a function`;
 * - SparseMatrix arguments: mathjs returns a DenseMatrix vector, native a SparseMatrix;
 * - a non-collection argument: mathjs labels a string `identifier | string`.
 * So the port in `src/geometry/mathjs-geometry-parity.ts` stays (differs by design); this file pins
 * both the agreement and every difference.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { intersect as nativeIntersect } from '@danielsimonjr/mathts-functions';
import { all, create } from '../../src/index.js';

type Instance = object;

function call(m: Instance, name: string, ...args: unknown[]): unknown {
  const fn: unknown = Reflect.get(m, name);
  if (typeof fn !== 'function') throw new TypeError(`no function ${name}`);
  return Reflect.apply(fn, m, args);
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

const oracle = mathjs.create(mathjs.all);
const compat = create(all);

const NUMBER_CASES: unknown[][] = [
  [
    [0, 0],
    [10, 10],
    [10, 0],
    [0, 10],
  ],
  [
    [0, 0],
    [1, 1],
    [0, 1],
    [1, 2],
  ],
  [
    [1, 1],
    [1, 1],
    [0, 0],
    [2, 2],
  ],
  [
    [0, 0],
    [1, 1],
    [2, 2],
    [3, 3],
  ],
  [
    [-0, 0],
    [1, 1],
    [1, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [1e200, 1e200],
    [1e200, 0],
    [0, 1e200],
  ],
  [
    [NaN, 0],
    [1, 1],
    [1, 0],
    [0, 1],
  ],
  [
    [0, 0, 0],
    [1, 1, 1],
    [0, 1, 0],
    [1, 0, 1],
  ],
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [1, 1, 0],
  ],
  [
    [0, 0, 0],
    [10, 10, 0],
    [10, 0, 0],
    [0, 10, 0],
  ],
  [
    [1, 0, 1],
    [4, -2, 2],
    [1, 1, 1, 6],
  ],
  [
    [0, 0, 0],
    [1, 1, 1],
    [1, 2, 3, 4],
  ],
  [[0, 0], [1], [1, 0], [0, 1]],
  [
    [0, 0],
    [1, 1],
    [1, 0],
    [0, 1, 2],
  ],
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
];

/** A line parallel to a plane: mathjs divides by zero, native does not. */
const PARALLEL_PLANE: unknown[][] = [
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 0, 1, 5],
  ],
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 0, 1, 0],
  ],
];

describe('intersect: native vs mathjs 15.3.0 (#2669)', () => {
  it('native equals mathjs on number inputs other than a line parallel to a plane', () => {
    for (const args of NUMBER_CASES) {
      const expected = render(() => call(oracle, 'intersect', ...args));
      expect(
        render(() => nativeIntersect(...args)),
        JSON.stringify(args)
      ).toBe(expected);
    }
  });

  it('native differs from mathjs for a line parallel to a plane (the port stays)', () => {
    for (const args of PARALLEL_PLANE) {
      const expected = render(() => call(oracle, 'intersect', ...args));
      expect(
        render(() => nativeIntersect(...args)),
        JSON.stringify(args)
      ).not.toBe(expected);
      expect(
        render(() => call(compat, 'intersect', ...args)),
        JSON.stringify(args)
      ).toBe(expected);
    }
  });

  it('native agrees on BigNumber and DenseMatrix crossing lines, differs elsewhere', () => {
    const crossing = [
      [0, 0],
      [10, 10],
      [10, 0],
      [0, 10],
    ];
    const parallel = [
      [0, 0, 0],
      [1, 0, 0],
      [0, 0, 1, 0],
    ];
    const forms: [string, (m: Instance, p: number[]) => unknown, boolean][] = [
      ['bignumber', (m, p) => p.map((x) => call(m, 'bignumber', x)), true],
      ['matrix', (m, p) => call(m, 'matrix', p), true],
      ['fraction', (m, p) => p.map((x) => call(m, 'fraction', x)), false],
      ['sparse', (m, p) => call(m, 'sparse', p), false],
    ];
    for (const [name, form, agrees] of forms) {
      for (const points of [crossing, parallel]) {
        const label = `${name} ${JSON.stringify(points)}`;
        const expected = render(() =>
          call(oracle, 'intersect', ...points.map((p) => form(oracle, p)))
        );
        const args = points.map((p) => form(compat, p));
        const native = render(() => nativeIntersect(...args));
        if (agrees && points === crossing) expect(native, label).toBe(expected);
        else expect(native, label).not.toBe(expected);
        expect(
          render(() => call(compat, 'intersect', ...args)),
          label
        ).toBe(expected);
      }
    }
  });

  it('native labels a string argument without the mathjs identifier type', () => {
    const args = ['a', 1, 2, 3];
    const expected = render(() => call(oracle, 'intersect', ...args));
    expect(expected).toContain('identifier | string');
    expect(render(() => nativeIntersect(...args))).not.toBe(expected);
    expect(render(() => call(compat, 'intersect', ...args))).toBe(expected);
  });

  it('compat equals mathjs on every measured case', () => {
    for (const args of [...NUMBER_CASES, ...PARALLEL_PLANE]) {
      expect(
        render(() => call(compat, 'intersect', ...args)),
        JSON.stringify(args)
      ).toBe(render(() => call(oracle, 'intersect', ...args)));
    }
  });
});
