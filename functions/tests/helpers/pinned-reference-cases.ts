/**
 * Runs the pinned reference cases written by the `*-ref.py` generators of a parity issue:
 * each case is `{ f, a, v, tol? }` (function name, arguments, reference value, relative tolerance).
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { expect } from 'vitest';

/** One pinned case. */
export interface ReferenceCase {
  f: string;
  a: unknown[];
  v: unknown;
  tol?: number;
}

/** Decode the JSON encoding of the generators: `"inf"`, `"-inf"`, `"nan"` and `{re, im}`. */
export function decodeReference(v: unknown): unknown {
  if (v === 'inf') return Infinity;
  if (v === '-inf') return -Infinity;
  if (v === 'nan') return NaN;
  if (Array.isArray(v)) return v.map(decodeReference);
  if (typeof v === 'object' && v !== null && 're' in v && 'im' in v) {
    return new Complex(Number(decodeReference(v.re)), Number(decodeReference(v.im)));
  }
  return v;
}

/** Relative error of `got` against `ref` (absolute when the reference is 0; `Infinity` on a shape mismatch). */
export function referenceError(got: unknown, ref: unknown): number {
  if (Array.isArray(ref)) {
    const list = got instanceof Float64Array ? Array.from(got) : got;
    if (!Array.isArray(list) || list.length !== ref.length) return Infinity;
    return ref.reduce((worst: number, r, i) => Math.max(worst, referenceError(list[i], r)), 0);
  }
  if (isComplex(ref) || isComplex(got)) {
    const g = isComplex(got) ? got : new Complex(Number(got), 0);
    const r = isComplex(ref) ? ref : new Complex(Number(ref), 0);
    const size = Math.hypot(r.re, r.im);
    const err = Math.hypot(g.re - r.re, g.im - r.im);
    return Number.isNaN(err) ? Infinity : size === 0 ? err : err / size;
  }
  if (typeof got !== 'number' || typeof ref !== 'number') return Infinity;
  if (Object.is(got, ref) || got === ref) return 0;
  if (!Number.isFinite(ref) || !Number.isFinite(got)) return Infinity;
  return ref === 0 ? Math.abs(got) : Math.abs(got / ref - 1);
}

/** Assert that one case agrees with its reference to `case.tol ?? defaultTol`. */
export function expectReference(
  fn: (...args: never[]) => unknown,
  c: ReferenceCase,
  defaultTol: number
): void {
  const got = fn(...(decodeReference(c.a) as never[]));
  const ref = decodeReference(c.v);
  const err = referenceError(got, ref);
  const label = `${c.f}(${JSON.stringify(c.a)}) = ${JSON.stringify(got)}, reference ${JSON.stringify(c.v)}, error ${err}`;
  expect(err <= (c.tol ?? defaultTol), label).toBe(true);
}
