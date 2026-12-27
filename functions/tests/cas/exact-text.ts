/**
 * Numbers behind exact text results, read by the public `evaluate`. The CAS tests of #1620 and
 * #1621 compare these numbers with values from SymPy or mpmath, so a result can have any
 * equivalent form.
 */
import { isComplex } from '@danielsimonjr/mathts-core';
import { expect } from 'vitest';
import { evaluate } from '../../src/support/evaluate.js';
import { polygamma } from '../../src/special/index.js';
import {
  DiscreteDelta,
  UnitStep,
} from '../../../cas/src/domain/discrete-calculus/discrete-transforms.js';

/** `[real part, imaginary part]`. */
export type Pair = readonly [number, number];

/** A `[re, im]` entry of a reference file, which JSON types as `number[]`. */
export function pairFrom(entry: readonly number[] | undefined): Pair {
  if (entry?.length !== 2) throw new TypeError(`not a pair: ${JSON.stringify(entry)}`);
  return [entry[0], entry[1]];
}

/** A value of the wrong type, given on purpose to an argument that a TypeScript caller cannot pass. */
export function wrongType<T>(value: unknown): T {
  return value as T;
}

/** The value of a text at a point. */
export function pairOf(text: string, point: Readonly<Record<string, unknown>> = {}): Pair {
  const value: unknown = evaluate(text, { UnitStep, DiscreteDelta, polygamma, ...point });
  if (typeof value === 'number') return [value, 0];
  if (isComplex(value)) return [value.re, value.im];
  throw new TypeError(`"${text}" gives ${String(value)}`);
}

/** A number or a Complex as a pair. */
export function asPair(value: unknown): Pair {
  if (typeof value === 'number') return [value, 0];
  if (isComplex(value)) return [value.re, value.im];
  if (typeof value === 'string') return pairOf(value);
  throw new TypeError(`not a number: ${String(value)}`);
}

/** Both parts agree within `tolerance`, relative to the size of the expected value (at least 1e-3). */
export function expectPair(got: Pair, want: Pair, tolerance: number, label = ''): void {
  const scale = Math.max(Math.hypot(want[0], want[1]), 1e-3);
  const error = Math.hypot(got[0] - want[0], got[1] - want[1]) / scale;
  expect(error, `${label}: got ${got}, want ${want}`).toBeLessThanOrEqual(tolerance);
}

/** Two lists hold the same numbers with the same multiplicities, in any order. */
export function expectSameSet(
  got: readonly Pair[],
  want: readonly Pair[],
  tolerance: number,
  label = ''
): void {
  expect(got.length, `${label}: number of values (got ${JSON.stringify(got)})`).toBe(want.length);
  const left = [...want];
  for (const g of got) {
    const gaps = left.map((w) => Math.hypot(g[0] - w[0], g[1] - w[1]));
    const k = gaps.indexOf(Math.min(...gaps));
    expectPair(g, left[k], tolerance, label);
    left.splice(k, 1);
  }
}
