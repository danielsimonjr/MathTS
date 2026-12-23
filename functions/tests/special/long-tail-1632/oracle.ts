/** Reading and comparing the reference files of `long-tail-1632-ref.py`. */
import { readFileSync } from 'node:fs';
import { Complex, isComplex } from '@danielsimonjr/mathts-core';

/** A value of the JSON files: numbers, "nan"/"inf"/"-inf", {re, im}, or nested lists. */
export type RefValue = number | boolean | string | { re: RefValue; im: RefValue } | RefValue[];

/** One reference row. */
export interface RefRow {
  args: RefValue[];
  value: RefValue;
}

const SPECIAL: Readonly<Record<string, number>> = { nan: NaN, inf: Infinity, '-inf': -Infinity };

/** Turn a JSON value into numbers, `Complex` values and arrays. */
export function decode(value: RefValue): unknown {
  if (typeof value === 'string') return SPECIAL[value];
  if (Array.isArray(value)) return value.map(decode);
  if (typeof value === 'object')
    return new Complex(Number(decode(value.re)), Number(decode(value.im)));
  return value;
}

/** Load a reference file; the caller names the type of its sections. */
export function loadReference<T>(topic: string): T {
  return JSON.parse(
    readFileSync(new URL(`./${topic}-1632-ref.json`, import.meta.url), 'utf8')
  ) as T;
}

/**
 * The largest error of `got` against `want`, element by element, relative to `max(|want|, floor)`.
 * A different shape or type, or a mismatch of NaN or infinity, gives Infinity.
 */
export function errorOf(got: unknown, want: unknown, floor = 0): number {
  if (typeof want === 'number') {
    if (typeof got !== 'number') return Infinity;
    if (Object.is(got, want) || got === want) return 0;
    if (!Number.isFinite(got) || !Number.isFinite(want)) return Infinity;
    return Math.abs(got - want) / Math.max(Math.abs(want), floor);
  }
  if (isComplex(want)) {
    if (!isComplex(got)) return Infinity;
    if (got.re === want.re && got.im === want.im) return 0;
    const error =
      Math.hypot(got.re - want.re, got.im - want.im) /
      Math.max(Math.hypot(want.re, want.im), floor);
    return Number.isNaN(error) ? Infinity : error;
  }
  if (Array.isArray(want)) {
    if (!Array.isArray(got) && !(got instanceof Float64Array)) return Infinity;
    if (got.length !== want.length) return Infinity;
    return want.reduce<number>((worst, w, i) => Math.max(worst, errorOf(got[i], w, floor)), 0);
  }
  return Infinity;
}

/** The rows of a section on which `fn` is worse than `tolerance`, for a readable failure. */
export function failures(
  fn: (...args: never[]) => unknown,
  rows: readonly RefRow[],
  tolerance: number,
  floor = 0
): string[] {
  if (rows.length === 0) return ['the section is empty'];
  return rows.flatMap((row) => {
    const args = row.args.map(decode);
    const got: unknown = Reflect.apply(fn, undefined, args);
    const error = errorOf(got, decode(row.value), floor);
    return error <= tolerance
      ? []
      : [`${fn.name}(${JSON.stringify(row.args)}) = ${JSON.stringify(got)}, error ${error}`];
  });
}
