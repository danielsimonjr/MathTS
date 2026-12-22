/**
 * Runtime validation utilities for the MathTS PDE and FEM subsystem.
 *
 * All public PDE/FEM functions validate types upfront and throw `TypeError` for
 * wrong argument types and `RangeError` for out-of-domain numeric values so
 * invalid inputs never silently produce NaN or hang.
 *
 * @packageDocumentation
 */

import type { PDERegionType, PDERegionTypeInput } from './types.js';

/** Assert that `value` is a finite number, throwing `TypeError` or `RangeError`. */
export function assertFiniteNumber(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number (got ${typeof value})`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite (got ${String(value)})`);
  }
  return value;
}

/** Assert that `value` is a strictly positive finite number. */
export function assertPositiveNumber(fn: string, name: string, value: unknown): number {
  const n = assertFiniteNumber(fn, name, value);
  if (!(n > 0)) {
    throw new RangeError(`${fn}: ${name} must be > 0 (got ${n})`);
  }
  return n;
}

/** Assert that `value` is a positive integer `>= minVal`. */
export function assertPositiveInt(fn: string, name: string, value: unknown, minVal = 1): number {
  const n = assertFiniteNumber(fn, name, value);
  if (!Number.isInteger(n) || n < minVal) {
    throw new RangeError(`${fn}: ${name} must be an integer >= ${minVal} (got ${n})`);
  }
  return n;
}

/** Assert that `value` is a non-null plain object (not an array). */
export function assertObject(fn: string, name: string, value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError(`${fn}: ${name} must be an object`);
  }
  return value as Record<string, unknown>;
}

/** Assert that `value` is a function. */
export function assertCallable(
  fn: string,
  name: string,
  value: unknown
): (...args: never[]) => unknown {
  if (typeof value !== 'function') {
    throw new TypeError(`${fn}: ${name} must be a function (got ${typeof value})`);
  }
  return value as (...args: never[]) => unknown;
}

/** Assert that `value` is a finite numeric array of at least `minLen` elements. */
export function assertFiniteNumberArray(
  fn: string,
  name: string,
  value: unknown,
  minLen = 1
): number[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${fn}: ${name} must be an array of numbers`);
  }
  if (value.length < minLen) {
    throw new RangeError(`${fn}: ${name} must have at least ${minLen} element(s)`);
  }
  const out = new Array<number>(value.length);
  for (let i = 0; i < value.length; i++) {
    out[i] = assertFiniteNumber(fn, `${name}[${i}]`, value[i]);
  }
  return out;
}

/** Normalize a region type string (`'edge'` -> `'Edge'`, etc.) with strict validation. */
export function normalizeRegionType(fn: string, regionType: unknown): PDERegionType {
  if (typeof regionType !== 'string') {
    throw new TypeError(
      `${fn}: regionType must be 'Edge', 'Face', 'Vertex', or 'Cell' (got ${typeof regionType})`
    );
  }
  const lower = regionType.toLowerCase();
  if (lower === 'edge') return 'Edge';
  if (lower === 'face') return 'Face';
  if (lower === 'vertex') return 'Vertex';
  if (lower === 'cell') return 'Cell';
  throw new TypeError(
    `${fn}: regionType must be 'Edge', 'Face', 'Vertex', or 'Cell' (got '${regionType}')`
  );
}

/** Normalize a single 1-based region ID or array of 1-based region IDs. */
export function normalizeRegionIDs(fn: string, ids: unknown): number[] {
  const arr = Array.isArray(ids) ? ids : [ids];
  if (arr.length === 0) {
    throw new RangeError(`${fn}: regionID must not be empty`);
  }
  const seen = new Set<number>();
  const out: number[] = [];
  for (let i = 0; i < arr.length; i++) {
    const id = assertPositiveInt(fn, `regionID[${i}]`, arr[i], 1);
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/** Validate a region type restricted to boundary entities (`Edge`, `Face`, `Vertex`). */
export function normalizeBoundaryRegionType(
  fn: string,
  regionType: PDERegionTypeInput | unknown
): 'Edge' | 'Face' | 'Vertex' {
  const rt = normalizeRegionType(fn, regionType);
  if (rt === 'Cell') {
    throw new TypeError(`${fn}: boundary regionType cannot be 'Cell'`);
  }
  return rt;
}

/** Check whether a number array contains any NaN or non-finite entry. */
export function hasNonFinite(arr: readonly number[]): boolean {
  for (let i = 0; i < arr.length; i++) {
    if (!Number.isFinite(arr[i])) return true;
  }
  return false;
}
