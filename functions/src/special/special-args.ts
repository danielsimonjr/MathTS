/**
 * Argument checks and element-wise lifting shared by the long-tail special functions.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import type { Cx } from '@danielsimonjr/mathts-core/special';

/** A real scalar or a flat real vector. */
export type RealArg = number | readonly number[] | Float64Array;

/** The result shape of an element-wise function of {@link RealArg} arguments. */
export type RealArgResult = number | number[] | Float64Array;

/**
 * An element-wise real function of one variable: a `number` gives a `number`, a `number[]` gives a
 * `number[]`, and a `Float64Array` gives a `Float64Array`.
 */
export interface RealUnaryFunction {
  (x: number): number;
  (x: readonly number[]): number[];
  (x: Float64Array): Float64Array;
}

/**
 * An element-wise real function of two variables. A scalar argument is broadcast against a vector;
 * two vectors must have equal lengths. The result is a `Float64Array` when a vector argument is one.
 */
export interface RealBinaryFunction {
  (x: number, y: number): number;
  (x: Float64Array, y: number | Float64Array): Float64Array;
  (x: number, y: Float64Array): Float64Array;
  (x: readonly number[], y: number | readonly number[]): number[];
  (x: number, y: readonly number[]): number[];
}

/** Throw a TypeError unless `v` is a `number`. */
export function requireNumber(fn: string, label: string, v: unknown): asserts v is number {
  if (typeof v !== 'number') {
    throw new TypeError(`${fn}: ${label} must be a number, got ${v === null ? 'null' : typeof v}`);
  }
}

/** Throw unless `v` is an integer `>= min` (TypeError for a non-number, RangeError otherwise). */
export function requireInteger(
  fn: string,
  label: string,
  v: unknown,
  min: number
): asserts v is number {
  requireNumber(fn, label, v);
  if (!Number.isInteger(v) || v < min) {
    throw new RangeError(`${fn}: ${label} must be an integer >= ${min}, got ${v}`);
  }
}

function isVector(v: unknown): v is readonly number[] | Float64Array {
  return v instanceof Float64Array || Array.isArray(v);
}

function element(
  fn: string,
  label: string,
  v: number | readonly number[] | Float64Array,
  i: number
) {
  const e = typeof v === 'number' ? v : v[i];
  requireNumber(fn, label, e);
  return e;
}

/** Lift a scalar kernel to {@link RealUnaryFunction}. */
export function liftUnary(
  fn: string,
  label: string,
  kernel: (x: number) => number
): RealUnaryFunction {
  function lifted(x: number): number;
  function lifted(x: readonly number[]): number[];
  function lifted(x: Float64Array): Float64Array;
  function lifted(x: RealArg): RealArgResult {
    if (typeof x === 'number') return kernel(x);
    if (x instanceof Float64Array) return x.map((v) => kernel(v));
    if (Array.isArray(x)) return x.map((_, i) => kernel(element(fn, `${label}[${i}]`, x, i)));
    throw new TypeError(
      `${fn}: ${label} must be a number, number[] or Float64Array, got ${typeof x}`
    );
  }
  return lifted;
}

/** Lift a scalar kernel of two variables to {@link RealBinaryFunction}. */
export function liftBinary(
  fn: string,
  labels: readonly [string, string],
  kernel: (x: number, y: number) => number
): RealBinaryFunction {
  function lifted(x: number, y: number): number;
  function lifted(x: Float64Array, y: number | Float64Array): Float64Array;
  function lifted(x: number, y: Float64Array): Float64Array;
  function lifted(x: readonly number[], y: number | readonly number[]): number[];
  function lifted(x: number, y: readonly number[]): number[];
  function lifted(x: RealArg, y: RealArg): RealArgResult {
    if (typeof x === 'number' && typeof y === 'number') return kernel(x, y);
    for (const [v, label] of [
      [x, labels[0]],
      [y, labels[1]],
    ] as const) {
      if (typeof v !== 'number' && !isVector(v)) {
        throw new TypeError(
          `${fn}: ${label} must be a number, number[] or Float64Array, got ${typeof v}`
        );
      }
    }
    const nx = typeof x === 'number' ? -1 : x.length;
    const ny = typeof y === 'number' ? -1 : y.length;
    if (nx >= 0 && ny >= 0 && nx !== ny) {
      throw new RangeError(`${fn}: length mismatch (${nx} vs ${ny})`);
    }
    const n = Math.max(nx, ny);
    const typedOut = x instanceof Float64Array || y instanceof Float64Array;
    const out = typedOut ? new Float64Array(n) : new Array<number>(n);
    for (let i = 0; i < n; i++) {
      out[i] = kernel(element(fn, labels[0], x, i), element(fn, labels[1], y, i));
    }
    return out;
  }
  return lifted;
}

/** Read a `number` or `Complex` argument as a real/imaginary pair. */
export function readScalar(fn: string, label: string, v: unknown): Cx {
  if (typeof v === 'number') return { re: v, im: 0 };
  if (isComplex(v)) return { re: v.re, im: v.im };
  throw new TypeError(
    `${fn}: ${label} must be a number or Complex, got ${v === null ? 'null' : typeof v}`
  );
}

/** Build a `Complex` from a real/imaginary pair, without a negative zero. */
export function toComplex(z: Cx): Complex {
  return new Complex(z.re === 0 ? 0 : z.re, z.im === 0 ? 0 : z.im);
}
