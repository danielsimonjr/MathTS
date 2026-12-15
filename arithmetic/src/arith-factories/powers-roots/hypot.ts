import { factory, flatten } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction, bigHypot } from '@danielsimonjr/mathts-core/factory-substrate';
import type { Decimal as BigNumber } from '@danielsimonjr/mathts-core/factory-substrate';
import { factoryChecks } from '@danielsimonjr/mathts-core/factory-substrate';
const { isComplex } = factoryChecks;
import { BigNumber as CoreBigNumber } from '@danielsimonjr/mathts-core';

// Type definitions for dependency injection
interface Matrix {
  toArray(): unknown[];
}

type NumericValue = number | BigNumber;

/** A scalar arithmetic op used here within the NumericValue domain. */
type NumericFn = (...args: NumericValue[]) => NumericValue;

interface HypotDependencies {
  typed: TypedFunction;
  abs: NumericFn;
  addScalar: NumericFn;
  divideScalar: NumericFn;
  multiplyScalar: NumericFn;
  sqrt: NumericFn;
  smaller: TypedFunction;
  isPositive: TypedFunction;
}

const name = 'hypot';
const dependencies = [
  'typed',
  'abs',
  'addScalar',
  'divideScalar',
  'multiplyScalar',
  'sqrt',
  'smaller',
  'isPositive',
];

const hypotFactory = (ieeeInfinity: boolean) =>
  factory(
    name,
    dependencies,
    ({
      typed,
      abs,
      addScalar,
      divideScalar,
      multiplyScalar,
      sqrt,
      smaller,
      isPositive,
    }: HypotDependencies): TypedFunction => {
      /**
       * Calculate the hypotenuse of a list with values. The hypotenuse is defined as:
       *
       *     hypot(a, b, c, ...) = sqrt(a^2 + b^2 + c^2 + ...)
       *
       * For matrix input, the hypotenuse is calculated for all values in the matrix.
       *
       * Syntax:
       *
       *     math.hypot(a, b, ...)
       *     math.hypot([a, b, c, ...])
       *
       * Examples:
       *
       *     math.hypot(3, 4)      // 5
       *     math.hypot(3, 4, 5)   // 7.0710678118654755
       *     math.hypot([3, 4, 5]) // 7.0710678118654755
       *     math.hypot(-2)        // 2
       *
       * See also:
       *
       *     abs, norm
       *
       * @param {... number | BigNumber | Array | Matrix} args    A list with numeric values or an Array or Matrix.
       *                                                          Matrix and Array input is flattened and returns a
       *                                                          single number for the whole matrix.
       * @return {number | BigNumber} Returns the hypothenusa of the input values.
       */
      return typed(name, {
        '... number | BigNumber': _hypot,

        Array: _hypot,

        Matrix: (M: Matrix): NumericValue => _hypot(flatten(M.toArray(), true) as NumericValue[]),
      }) as TypedFunction;

      /**
       * Calculate the hypotenuse for an Array with values
       * @param {Array.<number | BigNumber>} args
       * @return {number | BigNumber} Returns the result
       * @private
       */
      function _hypot(args: NumericValue[]): NumericValue {
        // code based on `hypot` from es6-shim:
        // https://github.com/paulmillr/es6-shim/blob/master/es6-shim.js#L1619-L1633
        // A BigNumber list is scaled by a power of ten, so a square cannot overflow (#1255).
        if (
          ieeeInfinity &&
          args.some((a) => a instanceof CoreBigNumber) &&
          args.every((a) => typeof a === 'number' || a instanceof CoreBigNumber)
        ) {
          return bigHypot(args as (number | CoreBigNumber)[]) as unknown as NumericValue;
        }
        // An infinite argument gives Infinity, also with a NaN (the IEEE 754 rule, #1259). The
        // scaled loop below cannot decide it: it divides Infinity by Infinity.
        let infinite = false;
        for (const a of args) {
          if (isComplex(a)) throw new TypeError('Unexpected type of argument to hypot');
          if (a === Infinity || a === -Infinity) infinite = true;
        }
        if (ieeeInfinity && infinite) return Infinity;
        let result: NumericValue = 0;
        let largest: NumericValue = 0;

        for (let i = 0; i < args.length; i++) {
          const value: NumericValue = abs(args[i]);
          if (smaller(largest, value)) {
            result = multiplyScalar(
              result,
              multiplyScalar(divideScalar(largest, value), divideScalar(largest, value))
            );
            result = addScalar(result, 1);
            largest = value;
          } else {
            result = addScalar(
              result,
              isPositive(value)
                ? multiplyScalar(divideScalar(value, largest), divideScalar(value, largest))
                : value
            );
          }
        }

        return multiplyScalar(largest, sqrt(result));
      }
    }
  );

export const createHypot = /* #__PURE__ */ hypotFactory(true);

/** Build the selected shim factory with MathJS non-finite arithmetic. */
export const createSelectedHypot = /* #__PURE__ */ hypotFactory(false);
