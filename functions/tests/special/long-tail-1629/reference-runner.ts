/**
 * Runs the cases of `special-1629-ref.json` (written by `special-1629-ref.py`, which names the
 * engine of every value) against the public exports.
 */
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import * as functions from '../../../src/index.js';
import reference from './special-1629-ref.json';

type Pair = readonly [re: number, im: number];
interface Case {
  readonly row: number;
  readonly args: readonly unknown[];
  readonly want: unknown;
  readonly tol: number;
}

const families: Readonly<Record<string, readonly (readonly unknown[])[]>> = reference.families;

const api: Readonly<Record<string, unknown>> = { ...functions };

/** Call an export by its name, with arguments that the compiler does not check. */
export function callExport(name: string, ...args: readonly unknown[]): unknown {
  const f = api[name];
  if (typeof f !== 'function') throw new Error(`${name} is not exported`);
  return Reflect.apply(f, undefined, args);
}

const SPECIAL_NUMBERS: Readonly<Record<string, number>> = {
  NaN: NaN,
  Infinity: Infinity,
  '-Infinity': -Infinity,
};

/** An argument from the file: `{ re, im }` becomes a Complex (the region has arrays there). */
function argument(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(argument);
  if (typeof value !== 'object' || value === null) return value;
  if ('re' in value && typeof value.re === 'number' && 'im' in value) {
    return new Complex(value.re, value.im as number);
  }
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, argument(v)]));
}

/** Every number of a nested value, in order; text stays text. */
function flatten(value: unknown): (Pair | string)[] {
  if (typeof value === 'number') return [[value, 0]];
  if (typeof value === 'bigint') return [[Number(value), 0]];
  if (typeof value === 'string') {
    return [value in SPECIAL_NUMBERS ? [SPECIAL_NUMBERS[value], 0] : value];
  }
  if (Array.isArray(value)) return value.flatMap(flatten);
  if (typeof value === 'object' && value !== null) {
    if ('re' in value && typeof value.re === 'number' && 'im' in value) {
      return [[value.re, value.im as number]];
    }
    return Object.values(value).flatMap(flatten);
  }
  throw new TypeError(`unexpected ${typeof value}`);
}

function relativeError(actual: Pair, expected: Pair): number {
  if (actual[0] === expected[0] && actual[1] === expected[1]) return 0;
  if (Number.isNaN(expected[0])) return Number.isNaN(actual[0]) ? 0 : Infinity;
  const size = Math.hypot(...expected);
  const error = Math.hypot(actual[0] - expected[0], actual[1] - expected[1]);
  // An expected 0 allows the rounding noise of a computation with values near 1.
  return size === 0 ? error / 1e3 : error / size;
}

/** Declare one test for each function of a family of the reference file. */
export function runFamily(
  family: string,
  adapt: Readonly<Record<string, (result: unknown) => unknown>> = {}
): void {
  const byFunction = new Map<string, Case[]>();
  for (const [row, fn, args, want, tol] of families[family]) {
    if (!Array.isArray(args)) throw new TypeError('the arguments must be an array');
    const entry = { row: Number(row), args, want, tol: Number(tol) };
    byFunction.set(String(fn), [...(byFunction.get(String(fn)) ?? []), entry]);
  }
  describe(`reference values: ${family}`, () => {
    for (const [fn, cases] of byFunction) {
      it(`row ${cases[0].row}: ${fn} (${cases.length} cases)`, () => {
        for (const { args, want, tol } of cases) {
          const label = `${fn}(${JSON.stringify(args)})`;
          const result = callExport(fn, ...args.map(argument));
          const actual = flatten(adapt[fn] ? adapt[fn](result) : result);
          const expected = flatten(want);
          expect(actual.length, label).toBe(expected.length);
          expected.forEach((e, i) => {
            const a = actual[i];
            if (typeof e === 'string' || typeof a === 'string') {
              expect(a, label).toBe(e);
              return;
            }
            const error = relativeError(a, e);
            expect(error, `${label}[${i}]: ${a} instead of ${e}`).toBeLessThanOrEqual(tol);
          });
        }
      });
    }
  });
}
