/**
 * #2669 part 1, complex wrapper row: the compat `Complex`, the native
 * `@danielsimonjr/mathts-core` `Complex` and the pinned mathjs 15.3.0 (complex.js 2.4.2).
 *
 * Measured 2026-12-12 over the 121 pairs of {0, -0, 1, -1, 0.5, 2, 1e-300, 1e300, ±Infinity,
 * NaN}: before this change the instance `sqrt`, `exp`, `log`, `abs` and `sign` of a Complex
 * differed from mathjs on 86 calls, because the mathjs factories call the prototype methods
 * and the compat class inherited the native kernels (IEEE signed zeros, scaled `hypot`). The
 * native kernels differ by design, so `CompatComplexBase` in `src/complex/mathjs-complex-prototype.ts`
 * carries the complex.js formulas for those five methods.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { Complex as NativeComplex } from '@danielsimonjr/mathts-core';
import { all, create } from '../../src/index.js';

const VALUES = [0, -0, 1, -1, 0.5, 2, 1e-300, 1e300, Infinity, -Infinity, NaN];
const PAIRS = VALUES.flatMap((re) => VALUES.map((im): [number, number] => [re, im]));
const METHODS = ['abs', 'sign', 'sqrt', 'exp', 'log'] as const;

function part(value: unknown): string {
  return Object.is(value, -0) ? '-0' : String(value);
}

function render(run: () => unknown): string {
  try {
    const value = run();
    if (value !== null && typeof value === 'object' && 're' in value && 'im' in value) {
      return `${part(value.re)},${part(value.im)}`;
    }
    return part(value);
  } catch (err) {
    return err instanceof Error ? `ERR ${err.constructor.name}: ${err.message}` : 'ERR';
  }
}

function callMethod(value: object, name: string): unknown {
  const fn: unknown = Reflect.get(value, name);
  if (typeof fn !== 'function') throw new TypeError(`no method ${name}`);
  return Reflect.apply(fn, value, []);
}

function callFunction(instance: object, name: string, arg: unknown): unknown {
  const fn: unknown = Reflect.get(instance, name);
  if (typeof fn !== 'function') throw new TypeError(`no function ${name}`);
  return Reflect.apply(fn, instance, [arg]);
}

describe('#2669 complex row: compat Complex equals mathjs 15.3.0', () => {
  const compat = create(all);

  for (const name of METHODS) {
    it(`${name}: instance function and prototype method match mathjs on 121 pairs`, () => {
      const mismatches: string[] = [];
      for (const [re, im] of PAIRS) {
        const expected = render(() => callFunction(mathjs, name, mathjs.complex(re, im)));
        const viaFunction = render(() => callFunction(compat, name, compat.complex(re, im)));
        const viaMethod = render(() => callMethod(new compat.Complex(re, im), name));
        const oracleMethod = render(() => callMethod(mathjs.complex(re, im), name));
        if (viaFunction !== expected) mismatches.push(`${name}(${re},${im}) fn ${viaFunction}`);
        if (viaMethod !== oracleMethod) mismatches.push(`${name}(${re},${im}) .m ${viaMethod}`);
      }
      expect(mismatches).toEqual([]);
    });
  }

  it('pins the by-design native differences that keep the wrapper', () => {
    const pins: Array<[string, number, number, string]> = [
      ['sqrt', -0, 0, '-0,0'],
      ['exp', 1, -0, '2.718281828459045,0'],
      ['log', 2, -0, '0.6931471805599453,0'],
      ['abs', 1e-300, 1e-300, '0'],
    ];
    for (const [name, re, im, expected] of pins) {
      expect(render(() => callMethod(mathjs.complex(re, im), name))).toBe(expected);
      expect(render(() => callMethod(new compat.Complex(re, im), name))).toBe(expected);
      expect(render(() => callMethod(new NativeComplex(re, im), name))).not.toBe(expected);
    }
  });
});
