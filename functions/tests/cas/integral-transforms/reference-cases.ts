/**
 * The runner of the #1622 reference files: call a function by name, evaluate the text that it
 * returns at the sample points, and compare with the value of the reference engine.
 */
import { expect } from 'vitest';
import * as mathts from '../../../src/index.js';
import { evaluate } from '../../../src/support/evaluate.js';

/** A complex reference value, as `[re, im]`. */
export type Value = readonly [number, number];

/** One sample point of a case. */
export interface Sample {
  at: Record<string, number>;
  value: readonly number[];
}

/** One call with its reference values. */
export interface ReferenceCase {
  fn: string;
  args: unknown[];
  engine: string;
  samples: Sample[];
}

/** JSON has no infinity, so a reference file writes it as text. */
function reviveInfinity(value: unknown): unknown {
  if (value === 'Infinity') return Infinity;
  if (value === '-Infinity') return -Infinity;
  if (Array.isArray(value)) return value.map(reviveInfinity);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, reviveInfinity(v)]));
  }
  return value;
}

/** Call an export of the package by its name. */
export function callByName(name: string, args: readonly unknown[]): unknown {
  const target: unknown = Reflect.get(mathts, name);
  if (typeof target !== 'function') throw new Error(`${name} is not exported`);
  return Reflect.apply(target, undefined, args.map(reviveInfinity));
}

/** The value of an expression as `[re, im]`. */
export function valueAt(text: string, at: Record<string, number>): Value {
  const v: unknown = evaluate(text, { ...at });
  if (typeof v === 'number') return [v, 0];
  if (v !== null && typeof v === 'object' && 're' in v && 'im' in v) {
    return [Number(v.re), Number(v.im)];
  }
  return [Number(v), 0];
}

/** Assert that a text has the reference value at every sample point. */
export function expectSamples(text: string, samples: readonly Sample[], tolerance = 1e-11): void {
  for (const { at, value } of samples) {
    const [re, im] = valueAt(text, at);
    const size = Math.max(1, Math.hypot(value[0], value[1]));
    const gap = Math.hypot(re - value[0], im - value[1]) / size;
    expect(
      gap,
      `${text} at ${JSON.stringify(at)}: ${re}, ${im} against ${value.join(', ')}`
    ).toBeLessThan(tolerance);
  }
}

/** Run one case. */
export function checkCase(c: ReferenceCase, tolerance?: number): void {
  const text = callByName(c.fn, c.args);
  if (typeof text !== 'string') throw new Error(`${c.fn} returned ${typeof text}`);
  expectSamples(text, c.samples, tolerance);
}

/** The title of a case. */
export const titleOf = (c: Pick<ReferenceCase, 'fn' | 'args'>): string =>
  `${c.fn}(${c.args.map((a) => JSON.stringify(a)).join(', ')})`;
