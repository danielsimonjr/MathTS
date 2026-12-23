/** Fixture reader and case runner of the NumPy oracle `orthogonal-series-ref.json` (#1615, #1616, #1617). */
import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import * as functions from '../../src/index.js';
import { runtimeExport } from './runtime-call.js';

/** JSON value of the fixture; complex numbers are `{ re, im }` and non-finite numbers are strings. */
export type Encoded = number | string | boolean | null | Encoded[] | { [key: string]: Encoded };

interface SeriesCase {
  fn: string;
  args: Encoded[];
  expected: Encoded;
  tol: number;
}

/** The pinned NumPy values. */
export const fixture = JSON.parse(
  readFileSync(new URL('../polynomial-arrays/orthogonal-series-ref.json', import.meta.url), 'utf8')
) as {
  versions: { numpy: string; python: string };
  cases: SeriesCase[];
  interpolate: Record<string, number[]>;
  classes: Record<string, Record<string, Encoded>>;
};

const SPECIAL: Record<string, number> = { nan: NaN, inf: Infinity, '-inf': -Infinity };

/** Turn a fixture value into the argument of a call. */
export function decode(value: Encoded): unknown {
  if (typeof value === 'string') return SPECIAL[value];
  if (Array.isArray(value)) return value.map(decode);
  if (typeof value !== 'object' || value === null) return value;
  if ('re' in value) return new Complex(value.re as number, value.im as number);
  return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, decode(v)]));
}

/** Collect the largest finite magnitude of a nested value. */
function magnitude(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? Math.abs(value) : 0;
  if (isComplex(value)) return Math.hypot(value.re, value.im);
  if (Array.isArray(value)) return value.reduce((max, v) => Math.max(max, magnitude(v)), 0);
  return 0;
}

/**
 * Compare nested values. The shapes and keys must be equal. An error counts relative to the
 * largest element of the array that holds the number, because Clenshaw sums and least-squares
 * solutions have that error bound; an element that is not finite must be the same.
 */
export function expectClose(
  actual: unknown,
  expected: unknown,
  tol: number,
  label = '',
  scale = 0
) {
  if (typeof expected === 'number') {
    // NumPy keeps a complex type when the imaginary part is zero; MathTS returns a number.
    if (!Number.isFinite(expected)) expect(actual, label).toBe(expected);
    else {
      expect(typeof actual, label).toBe('number');
      const error = Math.abs((actual as number) - expected);
      expect(error, `${label}: ${actual} vs ${expected}`).toBeLessThanOrEqual(
        tol * Math.max(scale, Math.abs(expected))
      );
    }
    return;
  }
  if (isComplex(expected)) {
    const value = typeof actual === 'number' ? new Complex(actual, 0) : actual;
    expect(isComplex(value), label).toBe(true);
    const { re, im } = value as Complex;
    expect(
      Math.hypot(re - expected.re, im - expected.im),
      `${label}: ${re}+${im}i vs ${expected.re}+${expected.im}i`
    ).toBeLessThanOrEqual(tol * Math.max(scale, Math.hypot(expected.re, expected.im)));
    return;
  }
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual), label).toBe(true);
    expect((actual as unknown[]).length, `${label} length`).toBe(expected.length);
    const size = Math.max(scale, magnitude(expected));
    expected.forEach((v, i) =>
      expectClose((actual as unknown[])[i], v, tol, `${label}[${i}]`, size)
    );
    return;
  }
  if (typeof expected === 'object' && expected !== null) {
    const record = actual as Record<string, unknown>;
    for (const [key, v] of Object.entries(expected)) {
      expectClose(record[key], v, tol, `${label}.${key}`, scale);
    }
    return;
  }
  expect(actual, label).toBe(expected);
}

/** Compare roots as a multiset: rounding can change the order of two close real parts. */
export function expectSameRoots(actual: unknown, expected: Encoded, tol: number, label: string) {
  const left = [...(actual as Complex[])];
  const wanted = decode(expected) as (Complex | number)[];
  expect(left.length, label).toBe(wanted.length);
  for (const w of wanted) {
    const z = typeof w === 'number' ? new Complex(w, 0) : w;
    const distances = left.map((v) => Math.hypot(v.re - z.re, v.im - z.im));
    const best = distances.indexOf(Math.min(...distances));
    expect(distances[best], `${label}: ${z}`).toBeLessThanOrEqual(tol * Math.max(1, z.abs()));
    left.splice(best, 1);
  }
}

/** Define one test for each function name; a name without a fixture case fails. */
export function testFunctionsAgainstNumpy(names: readonly string[]) {
  it.each(names)('%s', (name) => {
    const cases = fixture.cases.filter((c) => c.fn === name);
    expect(cases.length).toBeGreaterThan(0);
    const fn = runtimeExport(functions, name);
    expect(Reflect.get(functions, name)).toHaveProperty('name', name);
    for (const { args, expected, tol } of cases) {
      const label = `${name}(${JSON.stringify(args).slice(0, 200)})`;
      const actual = fn(...args.map(decode));
      if (name.endsWith('roots') && !name.endsWith('fromroots')) {
        expectSameRoots(actual, expected, tol, label);
      } else {
        expectClose(actual, decode(expected), tol, label);
      }
    }
  });
}

/** The function names that all five families share, for the prefix of one family. */
export function familyNames(prefix: string): string[] {
  const suffixes =
    '2poly add companion der div fit fromroots grid2d grid3d int line mul mulx pow roots sub trim val val2d val3d valnd vander vander2d vander3d weight';
  return [...suffixes.split(' ').map((s) => prefix + s), `poly2${prefix}`];
}
