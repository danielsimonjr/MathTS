/**
 * #1259 through the compat instance: `hypot`, `abs` of a Complex and `norm` follow the IEEE 754
 * rule. An infinite argument gives +Infinity, also with a NaN; else a NaN gives NaN.
 * The oracle is `Math.hypot`. mathjs 15.2.0 gives NaN for these rows; MathTS deviates on purpose.
 * `norm` left this list with #1791: the compat `norm` is the mathjs 15.3.0 function, and its
 * expected value is the oracle's.
 *
 * `distance` left this list with #1792: the compat `distance` is the mathjs 15.3.0 algorithm
 * (square, sum, square root), so an infinite coordinate next to a NaN gives NaN, as in mathjs.
 * The IEEE rule stays in the native `distance`, asserted below and in
 * `functions/tests/hypot-nan-1259.test.ts`.
 */
import { describe, it, expect } from 'vitest';
import { distance as nativeDistance } from '@danielsimonjr/mathts-functions';
import * as mathjs from 'mathjs';
import { create, all } from '../src/index.js';

type Fn = (...a: unknown[]) => unknown;
const m = create(all) as unknown as Record<
  'hypot' | 'abs' | 'complex' | 'norm' | 'distance' | 'evaluate' | 'bignumber',
  Fn
>;

const rows: number[][] = [
  [Infinity, NaN],
  [NaN, -Infinity],
  [Infinity, Infinity],
  [-Infinity, NaN, 1],
  [NaN, 3],
  [3, 4],
];

const num = (v: unknown): number => Number(v);
const oracle = mathjs as unknown as Record<'norm', Fn>;
/** A number, or a Complex as its two parts, so that NaN and Infinity compare exactly. */
const render = (v: unknown): string => {
  if (typeof v === 'number') return String(v);
  const z = v as { re: number; im: number };
  return `complex(${String(z.re)}, ${String(z.im)})`;
};

describe('compat Euclidean magnitudes follow the IEEE rule (#1259)', () => {
  it.each(rows)('hypot, norm and evaluate of (%s, ...)', (...args) => {
    const want = Math.hypot(...args);
    expect(m.hypot(...args)).toBe(want);
    expect(m.hypot(args)).toBe(want);
    expect(num(m.hypot(...args.map((x) => m.bignumber(x))))).toBe(want);
    // #1791: `norm` is the mathjs 15.3.0 function of the compat linear algebra, so it gives
    // what mathjs gives (`norm([Infinity, NaN])` is `Complex(NaN, NaN)` there).
    expect(render(m.norm(args))).toBe(render(oracle.norm(args)));
    expect(m.evaluate(`hypot(${args.map(String).join(', ')})`)).toBe(want);
  });

  it('abs of a Complex and distance', () => {
    expect(m.abs(m.complex(Infinity, NaN))).toBe(Infinity);
    expect(m.abs(m.complex(NaN, 3))).toBeNaN();
    expect(m.distance([0, 0], [Infinity, Infinity])).toBe(Infinity);
    // #1792: mathjs 15.3.0 gives NaN here; the native function keeps the IEEE rule.
    expect(m.distance([0, 0], [Infinity, NaN])).toBeNaN();
    expect(nativeDistance([0, 0], [Infinity, Infinity])).toBe(Infinity);
    expect(nativeDistance([0, 0], [Infinity, NaN])).toBe(Infinity);
  });
});
