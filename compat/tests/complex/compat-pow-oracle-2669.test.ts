/**
 * #2669 part 1, compat-pow row: Complex^Complex on the compat instance against the
 * pinned mathjs 15.3.0, and the measured inputs where core `Complex#pow` differs (the
 * reason `compat/src/complex/mathjs-compat-pow.ts` stays a port).
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { Complex } from '@danielsimonjr/mathts-core';
import { all, create } from '../../src/index.js';
import { compatComplexPow } from '../../src/complex/mathjs-compat-pow.js';

const VALUES = [0, -0, 1, -1, 2, -0.5, 3000, -3001, 1e-300, Infinity, -Infinity, NaN, 1.5];

function parts(value: unknown): [number, number] | string {
  if (value !== null && typeof value === 'object' && 're' in value && 'im' in value) {
    const { re, im } = value;
    if (typeof re === 'number' && typeof im === 'number') return [re, im];
  }
  return `non-complex ${String(value)}`;
}

function same(a: [number, number] | string, b: [number, number] | string): boolean {
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  return Object.is(a[0], b[0]) && Object.is(a[1], b[1]);
}

describe('Complex^Complex matches mathjs 15.3.0 (#2669)', () => {
  it('compat pow equals mathjs pow on the sweep, including -0', () => {
    const compat = create(all);
    const diffs: string[] = [];
    for (const a of VALUES)
      for (const b of VALUES)
        for (const c of VALUES)
          for (const d of VALUES) {
            const want = parts(mathjs.pow(mathjs.complex(a, b), mathjs.complex(c, d)));
            const got = parts(compat.pow(compat.complex(a, b), compat.complex(c, d)));
            if (!same(want, got)) diffs.push(`(${a},${b})^(${c},${d})`);
          }
    expect(diffs).toEqual([]);
  });

  it('core Complex#pow differs at zero operands, so the port stays', () => {
    const cases: Array<[number, number, number, number]> = [
      [0, 0, -1, 0],
      [0, 0, 2, 0],
      [0, 0, -0.5, 0],
    ];
    for (const [a, b, c, d] of cases) {
      const want = parts(mathjs.pow(mathjs.complex(a, b), mathjs.complex(c, d)));
      expect(same(parts(compatComplexPow(new Complex(a, b), new Complex(c, d))), want)).toBe(true);
      expect(same(parts(new Complex(a, b).pow(new Complex(c, d))), want)).toBe(false);
    }
  });
});
