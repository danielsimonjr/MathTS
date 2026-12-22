import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';

/** Invoke a function with arbitrary runtime arguments to test runtime validation without type casts. */
export function callRaw(fn: (...args: never[]) => unknown, ...args: unknown[]): unknown {
  return Reflect.apply(fn, undefined, args);
}

/** Decode JSON-encoded oracle values (`__NaN__`, `__Inf__`, `__-Inf__`, `__-0__`, `__complex__`). */
export function decodeOracle(v: unknown): unknown {
  if (v === '__NaN__') return NaN;
  if (v === '__Inf__') return Infinity;
  if (v === '__-Inf__') return -Infinity;
  if (v === '__-0__') return -0;
  if (Array.isArray(v)) return v.map(decodeOracle);
  if (typeof v === 'object' && v !== null && '__complex__' in v) {
    const pair = (v as { __complex__: [unknown, unknown] }).__complex__;
    return new Complex(decodeOracle(pair[0]) as number, decodeOracle(pair[1]) as number);
  }
  return v;
}

/** Load the pinned NumPy 2.5.5 / SciPy 1.18.1 / SymPy 1.14.0 oracle fixture JSON. */
export function loadOracleFixture(): Record<string, Record<string, unknown>> {
  const path = fileURLToPath(new URL('./numpy-ref-1608.json', import.meta.url));
  return JSON.parse(readFileSync(path, 'utf8')) as Record<string, Record<string, unknown>>;
}

/** Recursively assert structural equality treating `NaN` equal to `NaN` and comparing `Complex` parts. */
export function expectDeepMatch(actual: unknown, expected: unknown, relTol = 0): void {
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual)).toBe(true);
    const aArr = actual as unknown[];
    expect(aArr.length).toBe(expected.length);
    for (let i = 0; i < expected.length; i++) {
      expectDeepMatch(aArr[i], expected[i], relTol);
    }
    return;
  }
  if (expected instanceof Complex) {
    expect(actual).toBeInstanceOf(Complex);
    const c = actual as Complex;
    expectDeepMatch(c.re, expected.re, relTol);
    expectDeepMatch(c.im, expected.im, relTol);
    return;
  }
  if (typeof expected === 'number') {
    expect(typeof actual).toBe('number');
    const a = actual as number;
    if (Number.isNaN(expected)) {
      expect(Number.isNaN(a)).toBe(true);
    } else if (!Number.isFinite(expected) || relTol === 0) {
      expect(a).toBe(expected);
    } else {
      const tol = Math.max(relTol, relTol * Math.abs(expected));
      expect(Math.abs(a - expected)).toBeLessThanOrEqual(tol);
    }
    return;
  }
  expect(actual).toEqual(expected);
}
