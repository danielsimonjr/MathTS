/**
 * Argument helpers shared by the plain (not `mathTyped`) special functions: scalar checks,
 * number/Complex conversion and element-wise mapping over the array inputs.
 *
 * @packageDocumentation
 */

import type { Complex } from '@danielsimonjr/mathts-core';
import type { Cx } from '@danielsimonjr/mathts-core/special';
import {
  boxComplex as fromCx,
  complexArgument as toCx,
  integerArgument,
  kindOf,
  realArgument,
} from './broadcast-kernel.js';

export { fromCx, integerArgument, realArgument, toCx };

/** A real or complex scalar argument. */
export type ScalarOrComplex = number | Complex;

/** A real scalar or a one-dimensional real array. */
export type RealInput = number | readonly number[] | Float64Array;

/** The result shape of an element-wise real function: the shape of its argument. */
export type RealResult<T> = T extends number
  ? number
  : T extends Float64Array
    ? Float64Array
    : number[];

/** A real or complex scalar, or a one-dimensional array of them. */
export type ComplexInput = ScalarOrComplex | readonly ScalarOrComplex[] | Float64Array;

/** The result shape of an element-wise function that is real for real arguments. */
export type ComplexResult<T> = T extends number
  ? number
  : T extends Complex
    ? Complex
    : T extends Float64Array
      ? Float64Array
      : T extends readonly number[]
        ? number[]
        : ScalarOrComplex[];

/** The result shape of an element-wise function that is complex for every argument. */
export type AlwaysComplexResult<T> = T extends ScalarOrComplex ? Complex : Complex[];

/** Apply a real kernel to a scalar or to each element of an array (the result keeps the shape). */
export function mapReal<T extends RealInput>(
  fn: string,
  x: T,
  kernel: (x: number) => number
): RealResult<T> {
  let out: number | number[] | Float64Array;
  if (typeof x === 'number') {
    out = kernel(x);
  } else if (x instanceof Float64Array) {
    out = x.map(kernel);
  } else if (Array.isArray(x)) {
    out = x.map((v: unknown) => kernel(realArgument(fn, 'array element', v)));
  } else {
    throw new TypeError(`${fn}: x must be a number, number[] or Float64Array, got ${kindOf(x)}`);
  }
  return out as RealResult<T>;
}

/** Apply a kernel that is real on real arguments to a scalar or to each element of an array. */
export function mapComplex<T extends ComplexInput>(
  fn: string,
  z: T,
  real: (x: number) => number,
  complex: (z: Cx) => Cx
): ComplexResult<T> {
  const one = (v: unknown): ScalarOrComplex =>
    typeof v === 'number' ? real(v) : fromCx(complex(toCx(fn, 'z', v)));
  let out: ScalarOrComplex | ScalarOrComplex[] | Float64Array;
  if (z instanceof Float64Array) out = z.map(real);
  else if (Array.isArray(z)) out = z.map(one);
  else out = one(z);
  return out as ComplexResult<T>;
}

/** Apply a kernel with a complex result to a scalar or to each element of an array. */
export function mapToComplex<T extends ComplexInput>(
  fn: string,
  z: T,
  kernel: (z: Cx) => Cx
): AlwaysComplexResult<T> {
  const one = (v: unknown): Complex => fromCx(kernel(toCx(fn, 'z', v)));
  let out: Complex | Complex[];
  if (z instanceof Float64Array) out = Array.from(z, one);
  else if (Array.isArray(z)) out = z.map(one);
  else out = one(z);
  return out as AlwaysComplexResult<T>;
}
