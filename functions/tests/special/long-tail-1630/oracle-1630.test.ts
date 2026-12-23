/**
 * Differential oracle for issue #1630 (special functions, long tail part 2/4).
 *
 * `spec-1630-ref.json` is written by `spec-1630-ref.py` with mpmath 1.3.0 at 40 digits and
 * cross-checked there against scipy 1.18.1; no Python runs here. Each entry is `[args, expected]`.
 */
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import * as math from '../../../src/index.js';
import ref from './spec-1630-ref.json' with { type: 'json' };

/** JSON value to argument: `{re, im}` is a Complex, "Infinity" and "NaN" are numbers. */
function decode(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(decode);
  if (v === 'NaN' || v === 'Infinity' || v === '-Infinity') return Number(v);
  if (typeof v === 'object' && v !== null && 're' in v && 'im' in v) {
    return new Complex(decode(v.re) as number, decode(v.im) as number);
  }
  return v;
}

/** Relative error over all components: complex by modulus, lists (and records) by the worst one. */
function relativeError(got: unknown, want: unknown): number {
  if (Array.isArray(want)) {
    const list = Array.isArray(got) ? got : Object.values(got as Record<string, unknown>);
    if (list.length !== want.length) return Infinity;
    return Math.max(0, ...want.map((w, i) => relativeError(list[i], w)));
  }
  if (typeof want === 'number') {
    if (typeof got !== 'number') return Infinity;
    if (Object.is(got, want) || got === want) return 0;
    return want === 0 ? Math.abs(got) : Math.abs((got - want) / want);
  }
  const w = want as Complex;
  if (!(got instanceof Complex)) return Infinity;
  return Math.hypot(got.re - w.re, got.im - w.im) / Math.hypot(w.re, w.im);
}

/** Bound on the relative error; the largest measured one is below it for every function. */
const TOLERANCE = 1e-12;

describe('issue #1630 against mpmath and scipy', () => {
  for (const [name, cases] of Object.entries<unknown[][]>(ref.cases)) {
    it(`${name} (${cases.length} cases)`, () => {
      // `name.coeffs` is the coefficient list of the polynomial object that `name` returns.
      const [fn, property] = name.split('.');
      const f: unknown = Reflect.get(math, fn);
      if (typeof f !== 'function') throw new Error(`${fn} is not exported`);
      const failures: string[] = [];
      for (const [args, want] of cases) {
        const result: unknown = f(...(decode(args) as unknown[]));
        const got = property ? (result as Record<string, unknown>)[property] : result;
        const err = relativeError(got, decode(want));
        if (!(err <= TOLERANCE)) {
          failures.push(
            `${name}(${JSON.stringify(args)}): got ${JSON.stringify(got)}, want ${JSON.stringify(want)}, error ${err}`
          );
        }
      }
      expect(failures).toEqual([]);
    });
  }
});
