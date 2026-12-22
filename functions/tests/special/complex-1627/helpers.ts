import { expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';

/** Narrow an unknown return value to a real number. */
export function expectReal(v: unknown, label = 'value'): number {
  if (typeof v !== 'number') {
    throw new Error(`${label}: expected number, got ${typeof v}`);
  }
  return v;
}

/** Narrow a Complex or real number return value to `{ re, im }`. */
export function expectCx(v: unknown, label = 'value'): { re: number; im: number } {
  if (typeof v === 'number') return { re: v, im: 0 };
  if (v instanceof Complex) return { re: v.re, im: v.im };
  if (
    typeof v === 'object' &&
    v !== null &&
    're' in v &&
    'im' in v &&
    typeof v.re === 'number' &&
    typeof v.im === 'number'
  ) {
    return { re: v.re, im: v.im };
  }
  throw new Error(`${label}: expected Complex or number, got ${typeof v}`);
}

/** Assert real value matches expected within relative tolerance (with floor for near-zero values). */
export function assertRealClose(
  actual: unknown,
  expected: number,
  relTol: number,
  label = 'value',
  absFloor = 1e-13
): void {
  const a = expectReal(actual, label);
  const scale = Math.max(Math.abs(expected), absFloor);
  const err = Math.abs(a - expected) / scale;
  expect(err, `${label}: actual=${a}, expected=${expected}, relErr=${err}`).toBeLessThanOrEqual(
    relTol
  );
}

/** Assert complex value matches `[re, im]` within relative tolerance (using complex modulus). */
export function assertCxClose(
  actual: unknown,
  expected: readonly [number, number] | readonly number[],
  relTol: number,
  label = 'value',
  absFloor = 1e-13
): void {
  const a = expectCx(actual, label);
  const er = expected[0];
  const ei = expected[1];
  const diff = Math.hypot(a.re - er, a.im - ei);
  const scale = Math.max(Math.hypot(er, ei), absFloor);
  const err = diff / scale;
  expect(
    err,
    `${label}: actual=(${a.re}, ${a.im}), expected=(${er}, ${ei}), relErr=${err}`
  ).toBeLessThanOrEqual(relTol);
}
