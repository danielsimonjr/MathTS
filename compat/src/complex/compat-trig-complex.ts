/**
 * complex.js 2.4.2 direct and inverse trig for mathjs 15.3.0 compat (#1789).
 *
 * mathjs calls complex.js for every Complex trig argument. The native `Complex`
 * of MathTS follows the principal-value conventions with limits at infinity
 * (`tan(i∞) = i`, `csc(0) = ∞`) and signed-zero cuts; complex.js evaluates one
 * closed form per function, which gives `NaN` where that form is `∞/∞` or
 * `0·∞`, and a last digit that follows its own order of operations. Neither is
 * a bug of the other, so the native functions stay as they are and compat ports
 * the complex.js formulas, operation for operation.
 */

import { setFunctionShape } from '../function-metadata.js';
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { compatDecimalResult } from '../bignumber/bignumber.js';

type UnaryFn = (...args: unknown[]) => unknown;

/** Copy the name, arity and own properties (typed-function signatures) of `from` onto `to`. */
export function copyTrigFunctionSurface(from: UnaryFn, to: UnaryFn): void {
  setFunctionShape(to, from.name, from.length);
  for (const key of Reflect.ownKeys(from)) {
    if (key === 'length' || key === 'name' || key === 'prototype') continue;
    const desc = Object.getOwnPropertyDescriptor(from, key);
    if (desc && !Object.hasOwn(to, key)) {
      Object.defineProperty(to, key, desc);
    }
  }
}

/**
 * Route `Complex` inputs through the complex.js formula; leave other types to the factory.
 *
 * @param base - The typed trig factory underlying the compat export.
 * @param referenceFormula - The complex.js formula for one `Complex` argument.
 * @returns A unary function with the same surface as `base`.
 */
export function wrapCompatTrigComplexBranch(
  base: UnaryFn,
  referenceFormula: (z: Complex) => Complex
): UnaryFn {
  const wrapped: UnaryFn = (...args: unknown[]) => {
    const x = args[0];
    // A single Complex argument is already a successful dispatch. Other arities
    // and types go through `base` so typed-function still reports those errors.
    if (args.length === 1 && isComplex(x)) {
      return compatDecimalResult(referenceFormula(x));
    }
    return base(...args);
  };
  copyTrigFunctionSurface(base, wrapped);
  return wrapped;
}

/**
 * mathjs `asin` / `acos` of a number outside `[-1, 1]`.
 *
 * mathjs takes the real function inside `[-1, 1]` or with `predictable`, and
 * complex.js on `Complex(x, 0)` for every other number, `±Infinity` and NaN
 * included (`Complex(NaN, NaN)` at `±Infinity`, `π/2 - ∞i` at `1e300`). Inside
 * the interval, and with `predictable`, the base function returns the `Math`
 * value.
 *
 * @param base - The function that handles every other argument.
 * @param referenceFormula - The complex.js formula.
 * @param predictable - Whether the owning instance has `predictable: true`.
 * @returns A unary function with the same surface as `base`.
 */
export function wrapCompatArcNumberBranch(
  base: UnaryFn,
  referenceFormula: (z: Complex) => Complex,
  predictable: () => boolean
): UnaryFn {
  const wrapped: UnaryFn = (...args: unknown[]) => {
    const x = args[0];
    if (args.length === 1 && typeof x === 'number' && !(x >= -1 && x <= 1) && !predictable()) {
      return compatDecimalResult(referenceFormula(new Complex(x, 0)));
    }
    return base(...args);
  };
  copyTrigFunctionSurface(base, wrapped);
  return wrapped;
}
