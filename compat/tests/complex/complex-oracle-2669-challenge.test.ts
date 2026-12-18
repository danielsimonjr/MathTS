/**
 * #2669 slice 11 challenge: Complex prototype methods and cbrt vs pinned mathjs 15.3.0.
 * Fixed in slice 11 (complex.js overrides on CompatComplexBase); see
 * docs/baseline/1855-05-wp7-2669-s11-challenge.md.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { all, create } from '../../src/index.js';

const m = create(all);

function part(value: unknown): string {
  return Object.is(value, -0) ? '-0' : String(value);
}

function render(value: unknown): string {
  if (value !== null && typeof value === 'object' && 're' in value && 'im' in value) {
    return `${part(value.re)},${part(value.im)}`;
  }
  return part(value);
}

function callMethod(target: unknown, name: string): unknown {
  if (target === null || typeof target !== 'object') throw new TypeError('not an object');
  const method: unknown = Reflect.get(target, name);
  if (typeof method !== 'function') throw new TypeError(`no method ${name}`);
  return Reflect.apply(method, target, []);
}

const PROTO_CASES: [string, number, number][] = [
  ['tan', 0, 1e308],
  ['sec', 0, 1e308],
  ['csc', 0, 0],
  ['asin', 0, 0],
  ['acos', 0, 0],
  ['acosh', 0, 0],
  ['atanh', 0, 1e308],
  ['acsch', 0, 0],
  ['inverse', 0, 1e-300],
  ['expm1', 0, 1],
  ['isInfinite', 0, NaN],
];

describe('F1: Complex prototype methods match complex.js', () => {
  for (const [name, re, im] of PROTO_CASES) {
    it(`complex(${part(re)}, ${part(im)}).${name}()`, () => {
      const expected = render(callMethod(mathjs.complex(re, im), name));
      expect(render(callMethod(m.complex(re, im), name))).toBe(expected);
    });
  }
});

describe('F2: cbrt of a Complex matches mathjs', () => {
  it('cbrt(complex(0, -Infinity))', () => {
    const expected = render(Reflect.apply(mathjs.cbrt, undefined, [mathjs.complex(0, -Infinity)]));
    expect(render(m.cbrt(m.complex(0, -Infinity)))).toBe(expected);
  });
});
