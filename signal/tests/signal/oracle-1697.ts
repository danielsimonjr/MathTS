/** Shared comparison helpers and reference data of the #1697 differential tests. */
import { expect } from 'vitest';
import { readFileSync } from 'node:fs';

/** A complex number as the reference file stores it. */
export interface Cx {
  re: number;
  im: number;
}

/** Zeros, poles and gain. */
export interface Zpk {
  z: Cx[];
  p: Cx[];
  k: number;
}

/** Transfer-function coefficients. */
export interface Ba {
  b: number[];
  a: number[];
}

/** Frequency response. */
export interface Resp {
  w: number[];
  h: Cx[];
}

/** Read one section of the pinned reference values. */
export function readReference<T>(section: string): T {
  const url = new URL(
    '../../../functions/tests/fixtures/signal-filters-1697/signal-filters-1697-ref.json',
    import.meta.url
  );
  return JSON.parse(readFileSync(url, 'utf8'))[section] as T;
}

function flatten(x: unknown, out: number[]): number[] {
  if (typeof x === 'number') out.push(x);
  else if (typeof x === 'boolean') out.push(x ? 1 : 0);
  else if (Array.isArray(x) || ArrayBuffer.isView(x)) {
    for (const v of Array.from(x as ArrayLike<unknown>)) flatten(v, out);
  } else if (typeof x === 'object' && x !== null && 're' in x && 'im' in x) {
    flatten(x.re, out);
    flatten(x.im, out);
  } else throw new TypeError(`cannot compare ${String(x)}`);
  return out;
}

function shapeOf(x: unknown): string {
  return Array.isArray(x) || ArrayBuffer.isView(x)
    ? `[${Array.from(x as ArrayLike<unknown>, shapeOf).join(',')}]`
    : '.';
}

/** Compare nested real or complex arrays; `tol` is relative to the largest expected magnitude. */
export function expectClose(actual: unknown, expected: unknown, tol = 1e-12): void {
  expect(shapeOf(actual)).toBe(shapeOf(expected));
  const a = flatten(actual, []);
  const e = flatten(expected, []);
  const scale = Math.max(...e.map(Math.abs), 1e-300);
  let worst = 0;
  for (let i = 0; i < e.length; i++) {
    // A NaN in either array fails: the comparison below is false for it.
    const err = Math.abs(a[i] - e[i]) / scale;
    worst = err > worst || Number.isNaN(err) ? err : worst;
    if (Number.isNaN(worst)) break;
  }
  expect(worst).toBeLessThanOrEqual(tol);
}

/** Compare two sets of roots without regard to their order. */
export function expectRootSet(actual: readonly Cx[], expected: readonly Cx[], tol = 1e-12): void {
  expect(actual.length).toBe(expected.length);
  const rest = [...actual];
  for (const e of expected) {
    const distance = rest.map((r) => Math.hypot(r.re - e.re, r.im - e.im));
    const best = distance.indexOf(Math.min(...distance));
    expect(distance[best]).toBeLessThanOrEqual(tol * Math.max(1, Math.hypot(e.re, e.im)));
    rest.splice(best, 1);
  }
}

/** Compare two zero-pole-gain systems. */
export function expectZpk(actual: Zpk, expected: Zpk, tol = 1e-12): void {
  expectRootSet(actual.z, expected.z, tol);
  expectRootSet(actual.p, expected.p, tol);
  expectClose(actual.k, expected.k, tol);
}

/** Call a function with arguments that its type does not allow. */
export function callRaw(fn: Function, ...args: unknown[]): unknown {
  return Reflect.apply(fn, undefined, args);
}

/** Expect a `TypeError` for wrong types. */
export function expectTypeError(fn: Function, ...args: unknown[]): void {
  expect(() => callRaw(fn, ...args)).toThrow(TypeError);
}

/** Expect a `RangeError` for wrong values. */
export function expectRangeError(fn: Function, ...args: unknown[]): void {
  expect(() => callRaw(fn, ...args)).toThrow(RangeError);
}
