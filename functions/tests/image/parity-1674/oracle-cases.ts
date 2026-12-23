/**
 * Runs the pinned reference cases of the image parity fixtures (#1674, #1675).
 *
 * A fixture is `{ versions, inputs, cases }`. A case names an export of the package, its
 * arguments and the value that the reference engine returned. `{ "$": "name" }` in the arguments
 * stands for an entry of `inputs`; the strings `"NaN"`, `"Infinity"` and `"-Infinity"` stand for
 * the numbers that JSON cannot hold, and `"undefined"` for a skipped argument.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as mathts from '../../../src/index.js';

/** One reference case. */
export interface OracleCase {
  /** Export of the package. */
  fn: string;
  /** Label shown in the test name. */
  label: string;
  args: unknown[];
  expected: unknown;
  /** Relative tolerance; 0 asks for exact equality. Default 1e-12. */
  tol?: number;
}

/** A fixture file. */
export interface OracleFixture {
  versions: Record<string, string>;
  inputs: Record<string, unknown>;
  cases: OracleCase[];
}

const SPECIAL: Record<string, number | undefined> = {
  NaN: NaN,
  Infinity: Infinity,
  '-Infinity': -Infinity,
  undefined: undefined,
};

/** Replaces the encoded numbers and the input references of a fixture value. */
export function decode(value: unknown, inputs: Record<string, unknown> = {}): unknown {
  if (typeof value === 'string') return value in SPECIAL ? SPECIAL[value] : value;
  if (Array.isArray(value)) return value.map((v) => decode(v, inputs));
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 1 && entries[0][0] === '$') {
      return decode(inputs[String(entries[0][1])], inputs);
    }
    return Object.fromEntries(entries.map(([k, v]) => [k, decode(v, inputs)]));
  }
  return value;
}

/**
 * A value of a wrong type for an error test. The one place where the tests leave the static types:
 * the parameter gives the result its type.
 */
export function mistyped<T>(value: unknown): T {
  return value as T;
}

/** Loads a fixture that sits next to the calling test. */
export function loadFixture(url: URL): OracleFixture {
  return JSON.parse(readFileSync(url, 'utf8')) as OracleFixture;
}

/**
 * Asserts equal structure and equal numbers. A tolerance is relative to the largest finite
 * magnitude of the whole expected value, at least 1.
 */
export function expectClose(actual: unknown, expected: unknown, tol: number): void {
  let scale = 1;
  const visit = (v: unknown): void => {
    if (typeof v === 'number') {
      if (Number.isFinite(v)) scale = Math.max(scale, Math.abs(v));
    } else if (v !== null && typeof v === 'object') {
      Object.values(v).forEach(visit);
    }
  };
  visit(expected);
  const compare = (a: unknown, e: unknown, path: string): void => {
    if (typeof e === 'number') {
      if (typeof a !== 'number') throw new Error(`${path}: expected ${e}, got ${String(a)}`);
      const same = Object.is(a, e) || a === e || Math.abs(a - e) <= tol * scale;
      if (!same) throw new Error(`${path}: expected ${e}, got ${a} (difference ${a - e})`);
    } else if (Array.isArray(e)) {
      if (!Array.isArray(a) || a.length !== e.length) {
        throw new Error(
          `${path}: expected length ${e.length}, got ${Array.isArray(a) ? a.length : String(a)}`
        );
      }
      e.forEach((v, i) => compare(a[i], v, `${path}[${i}]`));
    } else if (e !== null && typeof e === 'object') {
      expect(a !== null && typeof a === 'object', path).toBe(true);
      const actualObject = a as Record<string, unknown>;
      for (const [k, v] of Object.entries(e)) compare(actualObject[k], v, `${path}.${k}`);
    } else {
      expect(a, path).toEqual(e);
    }
  };
  compare(actual, expected, 'result');
}

/** Registers one test per case, grouped by function. */
export function runCases(title: string, fixture: OracleFixture): void {
  const call = (name: string, args: unknown[]): unknown => {
    const fn: unknown = Reflect.get(mathts, name);
    if (typeof fn !== 'function') throw new TypeError(`${name} is not an exported function`);
    return Reflect.apply(fn, undefined, args);
  };
  const groups = new Map<string, OracleCase[]>();
  for (const c of fixture.cases) groups.set(c.fn, [...(groups.get(c.fn) ?? []), c]);
  describe(title, () => {
    for (const [fn, cases] of groups) {
      it(`${fn}: ${cases.length} reference case(s)`, () => {
        for (const c of cases) {
          const result = call(fn, decode(c.args, fixture.inputs) as unknown[]);
          try {
            expectClose(result, decode(c.expected, fixture.inputs), c.tol ?? 1e-12);
          } catch (error) {
            throw new Error(`${fn} (${c.label}): ${(error as Error).message}`, { cause: error });
          }
        }
      });
    }
  });
}
