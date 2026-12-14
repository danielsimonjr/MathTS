/** Compare the shim’s Euclidean magnitudes with the public MathJS oracle. */
import { describe, it, expect } from 'vitest';
import { distance as nativeDistance, hypot as nativeHypot } from '@danielsimonjr/mathts-functions';
import * as mathjs from 'mathjs';
import { create, all, hypot, hypotDependencies } from '../../../src/index.js';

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
const oracle = mathjs as unknown as Record<'norm' | 'hypot' | 'bignumber', Fn>;
const selected = create({ hypotDependencies }).hypot as Fn;
/** A number, or a Complex as its two parts, so that NaN and Infinity compare exactly. */
const render = (v: unknown): string => {
  if (typeof v === 'number') return String(v);
  const z = v as { re: number; im: number };
  return `complex(${String(z.re)}, ${String(z.im)})`;
};

describe('shim Euclidean magnitudes (#1259, #1852)', () => {
  it.each(rows)('hypot, norm and evaluate of (%s, ...)', (...args) => {
    const want = oracle.hypot(...args);
    expect(m.hypot(...args)).toBe(want);
    expect(Reflect.apply(hypot, undefined, args)).toBe(want);
    expect(m.hypot(args)).toBe(oracle.hypot(args));
    expect(selected(...args)).toBe(want);
    expect(selected(args)).toBe(oracle.hypot(args));
    const decimalArgs = args.map((x) => m.bignumber(x));
    const decimalResult = num(oracle.hypot(...args.map((x) => oracle.bignumber(x))));
    expect(num(m.hypot(...decimalArgs))).toBe(decimalResult);
    expect(num(selected(...decimalArgs))).toBe(decimalResult);
    expect(Reflect.apply(nativeHypot, undefined, args)).toBe(Math.hypot(...args));
    // #1791: `norm` is the mathjs 15.3.0 function of the compat linear algebra, so it gives
    // what mathjs gives (`norm([Infinity, NaN])` is `Complex(NaN, NaN)` there).
    expect(render(m.norm(args))).toBe(render(oracle.norm(args)));
    expect(m.evaluate(`hypot(${args.map(String).join(', ')})`)).toBe(want);
  });

  it('abs of a Complex and distance', () => {
    // #2669: mathjs 15.3.0 (complex.js `hypot`) gives NaN here, not Infinity.
    const oracleAbs: unknown = Reflect.apply(mathjs.abs, undefined, [
      mathjs.complex(Infinity, NaN),
    ]);
    expect(m.abs(m.complex(Infinity, NaN))).toBe(oracleAbs);
    expect(oracleAbs).toBeNaN();
    expect(m.abs(m.complex(NaN, 3))).toBeNaN();
    expect(m.distance([0, 0], [Infinity, Infinity])).toBe(Infinity);
    // #1792: mathjs 15.3.0 gives NaN here; the native function keeps the IEEE rule.
    expect(m.distance([0, 0], [Infinity, NaN])).toBeNaN();
    expect(nativeDistance([0, 0], [Infinity, Infinity])).toBe(Infinity);
    expect(nativeDistance([0, 0], [Infinity, NaN])).toBe(Infinity);
  });
});
