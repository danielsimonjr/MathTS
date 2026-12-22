/**
 * Create a typed-function which checks the types of the arguments and
 * can match them against multiple provided signatures. The typed-function
 * automatically converts inputs in order to find a matching signature.
 * Typed functions throw informative errors in case of wrong input arguments.
 *
 * See the library [typed-function](https://github.com/josdejong/typed-function)
 * for detailed documentation.
 *
 * Syntax:
 *
 *     math.typed(name, signatures) : function
 *     math.typed(signatures) : function
 *
 * Examples:
 *
 *     // create a typed function with multiple types per argument (type union)
 *     const fn2 = typed({
 *       'number | boolean': function (b) {
 *         return 'b is a number or boolean'
 *       },
 *       'string, number | boolean': function (a, b) {
 *         return 'a is a string, b is a number or boolean'
 *       }
 *     })
 *
 *     // create a typed function with an any type argument
 *     const log = typed({
 *       'string, any': function (event, data) {
 *         console.log('event: ' + event + ', data: ' + JSON.stringify(data))
 *       }
 *     })
 *
 * @param name       Optional name for the typed-function
 * @param signatures Object with one or multiple function signatures
 * @returns The created typed-function
 */

import { Fraction as CoreFraction } from '@danielsimonjr/mathts-core';
import { bigintToNumber } from '../../typed-function/number-input.js';
import type { TypedInstance } from '../../typed-function/mathts-typed.js';
import { typed as typedFunction } from '@danielsimonjr/mathts-typed-function';
import { factory, type FactoryFunction } from './factory.js';
import {
  isAccessorNode,
  isArray,
  isArrayNode,
  isAssignmentNode,
  isBigInt,
  isBigNumber,
  isBlockNode,
  isBoolean,
  isChain,
  isCollection,
  isComplex,
  isConditionalNode,
  isConstantNode,
  isDate,
  isDenseMatrix,
  isFraction,
  isFunction,
  isFunctionAssignmentNode,
  isFunctionNode,
  isHelp,
  isIndex,
  isIndexNode,
  isMap,
  isMatrix,
  isNode,
  isNull,
  isNumber,
  isObject,
  isObjectNode,
  isOperatorNode,
  isParenthesisNode,
  isRange,
  isRangeNode,
  isRegExp,
  isRelationalNode,
  isResultSet,
  isSparseMatrix,
  isString,
  isSymbolNode,
  isUndefined,
  isUnit,
} from '../predicates/factory-guards.js';
import { digits } from '../../numeric/number.js';

/**
 * Type definition for a signature map used in typed functions
 */
export type TypedSignatures = Record<string, (...args: unknown[]) => unknown>;

/**
 * The signatures accepted when creating a typed function. Implementations are typed
 * `(...args: never[]) => unknown`, the top type for "any function" in an input
 * position (see `referToSelf` below).
 */
type TypedSignatureMap = Record<string, (...args: never[]) => unknown>;

/**
 * Type definition for a typed function
 */
export interface TypedFunction {
  // Creating a typed function: `typed(name, signatures, ...moreSignatures)`. Without
  // this overload the call returned `unknown`, so every factory built from `typed(...)`
  // was typed as a value, and 131 public exports (`det`, `inv`, `zeros`, `median`, ...)
  // could not be called from TypeScript without a cast. This one interface also types
  // every created function (`size`, `conj`, ... are dependencies of this type), so the
  // overload is limited to the named form: a one-argument `typed(signatures)` overload
  // also matched ordinary calls such as `size(matrix)`, whose argument is an object of
  // methods. The few internal one-argument creations keep the `unknown` result. A
  // signature source may also be an existing typed function, whose signatures merge in.
  (
    name: string,
    signatures: TypedSignatureMap | TypedFunction,
    ...moreSignatures: Array<TypedSignatureMap | TypedFunction>
  ): TypedFunction;
  (...args: unknown[]): unknown;
  /** The signatures of this typed function (always present on a typed function) */
  signatures: TypedSignatures;
  /** Check if a value is a typed function */
  isTypedFunction: (value: unknown) => value is TypedFunction;
  // The callback's *returned* implementation is stored by typed-function and
  // later called with validated args. Typed as `(...args: never[]) => unknown`
  // (the correct top-type for "any function" in an input position) so that
  // implementations declared with concrete parameter types are accepted under
  // `strictFunctionTypes` (where function params are contravariant — an
  // `unknown[]` param list would reject every concrete-typed impl).
  referToSelf: (
    callback: (self: TypedFunction) => (...args: never[]) => unknown
  ) => (...args: unknown[]) => unknown;
  // typed-function's `referTo(...signatureNames, callback)`: one variadic call with the
  // callback last, as the library publishes it. This was typed as a curried
  // `referTo(...names)(callback)`, which nothing calls, so five factories cast around it.
  referTo: (
    ...args: [
      ...signatureNames: string[],
      callback: (...refs: Array<(...args: unknown[]) => unknown>) => (...args: never[]) => unknown,
    ]
  ) => (...args: unknown[]) => unknown;
  create: () => TypedFunction;
  addTypes: (types: TypeDefinition[]) => void;
  addConversions: (conversions: TypeConversion[]) => void;
  addConversion: (conversion: TypeConversion) => void;
  /** Remove a conversion; `conversion.convert` must be the registered function. */
  removeConversion: (conversion: TypeConversion) => void;
  clear: () => void;
  onMismatch: (name: string, args: unknown[], signatures: TypedSignatures) => unknown;
  createError: (name: string, args: unknown[], signatures: TypedSignatures) => Error;
  // `find` throws a TypeError when no matching signature exists (it never
  // returns null), matching typed-function's published `find` contract.
  find: (fn: TypedFunction, signature: string | string[]) => (...args: unknown[]) => unknown;
  resolve: (
    fn: TypedFunction,
    args: unknown[]
  ) => {
    implementation: (...args: unknown[]) => unknown;
    params: string[];
  } | null;
}

/**
 * Constructor type for BigNumber
 */
interface BigNumberConstructor {
  new (value: number | string | bigint): unknown;
}

/**
 * Constructor type for Complex numbers
 */
interface ComplexConstructor {
  new (re: number | string, im?: number): unknown;
}

/**
 * Constructor type for DenseMatrix
 */
interface DenseMatrixConstructor {
  new (data: unknown[]): unknown;
}

/**
 * Constructor type for Fraction
 */
interface FractionConstructor {
  new (value: number | string | bigint): { valueOf: () => number };
}

/**
 * Type for the dependencies required by createTyped
 */
interface TypedDependencies {
  BigNumber?: BigNumberConstructor;
  Complex?: ComplexConstructor;
  DenseMatrix?: DenseMatrixConstructor;
  Fraction?: FractionConstructor;
}

/**
 * Type definition for a type test function
 */
export type TypeTest = (value: unknown) => boolean;

/**
 * Type definition for a type conversion function
 */
export type TypeConversion = {
  from: string;
  to: string;
  convert: (value: unknown) => unknown;
};

/**
 * Type definition for a type definition
 */
export type TypeDefinition = {
  name: string;
  test: TypeTest;
};

const dependencies = ['?BigNumber', '?Complex', '?DenseMatrix', '?Fraction'];

/**
 * The one conversion of {@link createTyped} that mathjs 15.3.0 does not have. mathjs has no
 * implicit Fraction to number conversion, so a function with no Fraction signature rejects a
 * Fraction there. A caller that needs the mathjs dispatch removes it with
 * `typed.removeConversion(fractionToNumberConversion)`.
 */
export const fractionToNumberConversion: {
  from: string;
  to: string;
  convert: (x: unknown) => number;
} = {
  from: 'Fraction',
  to: 'number',
  convert: function (x: unknown): number {
    const frac = x as { valueOf: () => number };
    return frac.valueOf();
  },
};

/**
 * Factory function for creating a new typed instance
 * @param dependencies Object with data types like Complex and BigNumber
 * @returns The typed function
 */
export const createTyped: FactoryFunction<TypedInstance> = /* #__PURE__ */ factory(
  'typed',
  dependencies,
  function createTyped({
    BigNumber,
    Complex,
    DenseMatrix,
    Fraction,
  }: TypedDependencies): TypedInstance {
    // TODO: typed-function must be able to silently ignore signatures with unknown data types

    // get a new instance of typed-function
    const _typed = typedFunction.create();

    // define all types. The order of the types determines in which order function
    // arguments are type-checked (so for performance it's important to put the
    // most used types first).
    _typed.clear();
    _typed.addTypes([
      { name: 'number', test: isNumber },
      { name: 'Complex', test: isComplex },
      { name: 'BigNumber', test: isBigNumber },
      { name: 'bigint', test: isBigInt },
      { name: 'Fraction', test: isFraction },
      { name: 'Unit', test: isUnit },
      // The following type matches a valid variable name, i.e., an alphanumeric
      // string starting with an alphabetic character. It is used (at least)
      // in the definition of the derivative() function, as the argument telling
      // what to differentiate over must (currently) be a variable.
      // TODO: deprecate the identifier type (it's not used anymore, see https://github.com/josdejong/mathjs/issues/3253)
      {
        name: 'identifier',
        // Using simpler regex for TS compatibility (original: /^\p{L}[\p{L}\d]*$/u)
        test: (s: unknown): boolean => isString(s) && /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(s),
      },
      { name: 'string', test: isString },
      { name: 'Chain', test: isChain },
      { name: 'Array', test: isArray },
      { name: 'Matrix', test: isMatrix },
      { name: 'DenseMatrix', test: isDenseMatrix },
      { name: 'SparseMatrix', test: isSparseMatrix },
      { name: 'Range', test: isRange },
      { name: 'Index', test: isIndex },
      { name: 'boolean', test: isBoolean },
      { name: 'ResultSet', test: isResultSet },
      { name: 'Help', test: isHelp },
      { name: 'function', test: isFunction },
      { name: 'Date', test: isDate },
      { name: 'RegExp', test: isRegExp },
      { name: 'null', test: isNull },
      { name: 'undefined', test: isUndefined },

      { name: 'AccessorNode', test: isAccessorNode },
      { name: 'ArrayNode', test: isArrayNode },
      { name: 'AssignmentNode', test: isAssignmentNode },
      { name: 'BlockNode', test: isBlockNode },
      { name: 'ConditionalNode', test: isConditionalNode },
      { name: 'ConstantNode', test: isConstantNode },
      { name: 'FunctionNode', test: isFunctionNode },
      { name: 'FunctionAssignmentNode', test: isFunctionAssignmentNode },
      { name: 'IndexNode', test: isIndexNode },
      { name: 'Node', test: isNode },
      { name: 'ObjectNode', test: isObjectNode },
      { name: 'OperatorNode', test: isOperatorNode },
      { name: 'ParenthesisNode', test: isParenthesisNode },
      { name: 'RangeNode', test: isRangeNode },
      { name: 'RelationalNode', test: isRelationalNode },
      { name: 'SymbolNode', test: isSymbolNode },

      { name: 'Map', test: isMap },
      { name: 'Object', test: isObject }, // order 'Object' last, it matches on other classes too
    ] as TypeDefinition[]);

    _typed.addConversions([
      {
        from: 'number',
        to: 'BigNumber',
        convert: function (x: number) {
          if (!BigNumber) {
            throwNoBignumber(x);
          }

          // note: conversion from number to BigNumber can fail if x has >15 digits
          if (digits(x) > 15) {
            throw new TypeError(
              'Cannot implicitly convert a number with >15 significant digits to BigNumber ' +
                '(value: ' +
                x +
                '). ' +
                'Use function bignumber(x) to convert to BigNumber.'
            );
          }
          return new BigNumber(x);
        },
      },
      {
        from: 'number',
        to: 'Complex',
        convert: function (x: number) {
          if (!Complex) {
            throwNoComplex(x);
          }

          return new Complex(x, 0);
        },
      },
      {
        from: 'BigNumber',
        to: 'Complex',
        convert: function (x: unknown) {
          if (!Complex) {
            throwNoComplex(x);
          }

          const bigNum = x as { toNumber: () => number };
          return new Complex(bigNum.toNumber(), 0);
        },
      },
      {
        from: 'bigint',
        to: 'number',
        convert: function (x: bigint): number {
          // The safe-range guard is the one implementation in core (#3803, #1566).
          return bigintToNumber(x);
        },
      },
      {
        from: 'bigint',
        to: 'BigNumber',
        convert: function (x: bigint) {
          if (!BigNumber) {
            throwNoBignumber(x);
          }

          return new BigNumber(x.toString());
        },
      },
      {
        from: 'bigint',
        to: 'Fraction',
        convert: function (x: bigint) {
          if (!Fraction) {
            throwNoFraction(x);
          }

          return new Fraction(x);
        },
      },
      {
        from: 'Fraction',
        to: 'BigNumber',
        convert: function (_x: unknown) {
          throw new TypeError(
            'Cannot implicitly convert a Fraction to BigNumber or vice versa. ' +
              'Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.'
          );
        },
      },
      {
        from: 'Fraction',
        to: 'Complex',
        convert: function (x: unknown) {
          if (!Complex) {
            throwNoComplex(x);
          }

          const frac = x as { valueOf: () => number };
          return new Complex(frac.valueOf(), 0);
        },
      },
      {
        from: 'number',
        to: 'Fraction',
        convert: function (x: number) {
          if (!Fraction) {
            throwNoFraction(x);
          }

          const f =
            Fraction === CoreFraction ? CoreFraction.fromNumber(x, 10000000n) : new Fraction(x);
          if (f.valueOf() !== x) {
            throw new TypeError(
              'Cannot implicitly convert a number to a Fraction when there will be a loss of precision ' +
                '(value: ' +
                x +
                '). ' +
                'Use function fraction(x) to convert to Fraction.'
            );
          }
          return f;
        },
      },
      fractionToNumberConversion,
      {
        from: 'string',
        to: 'number',
        convert: function (x: string): number {
          const n = Number(x);
          if (isNaN(n)) {
            throw new Error('Cannot convert "' + x + '" to a number');
          }
          return n;
        },
      },
      {
        from: 'string',
        to: 'BigNumber',
        convert: function (x: string) {
          if (!BigNumber) {
            throwNoBignumber(x);
          }

          try {
            return new BigNumber(x);
          } catch {
            throw new Error('Cannot convert "' + x + '" to BigNumber');
          }
        },
      },
      {
        from: 'string',
        to: 'bigint',
        convert: function (x: string): bigint {
          try {
            return BigInt(x);
          } catch {
            throw new Error('Cannot convert "' + x + '" to BigInt');
          }
        },
      },
      {
        from: 'string',
        to: 'Fraction',
        convert: function (x: string) {
          if (!Fraction) {
            throwNoFraction(x);
          }

          try {
            return new Fraction(x);
          } catch {
            throw new Error('Cannot convert "' + x + '" to Fraction');
          }
        },
      },
      {
        from: 'string',
        to: 'Complex',
        convert: function (x: string) {
          if (!Complex) {
            throwNoComplex(x);
          }

          try {
            return new Complex(x);
          } catch {
            throw new Error('Cannot convert "' + x + '" to Complex');
          }
        },
      },
      {
        from: 'boolean',
        to: 'number',
        convert: function (x: boolean): number {
          return +x;
        },
      },
      {
        from: 'boolean',
        to: 'BigNumber',
        convert: function (x: boolean) {
          if (!BigNumber) {
            throwNoBignumber(x);
          }

          return new BigNumber(+x);
        },
      },
      {
        from: 'boolean',
        to: 'bigint',
        convert: function (x: boolean): bigint {
          return BigInt(+x);
        },
      },
      {
        from: 'boolean',
        to: 'Fraction',
        convert: function (x: boolean) {
          if (!Fraction) {
            throwNoFraction(x);
          }

          return new Fraction(+x);
        },
      },
      {
        from: 'boolean',
        to: 'string',
        convert: function (x: boolean): string {
          return String(x);
        },
      },
      {
        from: 'Array',
        to: 'Matrix',
        convert: function (array: unknown) {
          if (!DenseMatrix) {
            throwNoMatrix();
          }

          return new DenseMatrix(array as unknown[]);
        },
      },
      {
        from: 'Matrix',
        to: 'Array',
        convert: function (matrix: unknown): unknown[] {
          const mat = matrix as { valueOf: () => unknown[] };
          return mat.valueOf();
        },
      },
    ] as TypeConversion[]);

    // Provide a suggestion on how to call a function elementwise
    // This was added primarily as guidance for the v10 -> v11 transition,
    // and could potentially be removed in the future if it no longer seems
    // to be helpful.
    _typed.onMismatch = (name, args, signatures) => {
      const usualError = _typed.createError(name, args, signatures);
      if (
        ['wrongType', 'mismatch'].includes(usualError.data.category) &&
        args.length === 1 &&
        isCollection(args[0]) &&
        // check if the function can be unary:
        Object.keys(signatures).some((sig) => !sig.includes(','))
      ) {
        const err = new TypeError(
          `Function '${name}' doesn't apply to matrices. To call it ` +
            `elementwise on a matrix 'M', try 'map(M, ${name})'.`
        ) as TypeError & { data: { category: string } };
        err.data = usualError.data;
        throw err;
      }
      throw usualError;
    };

    return _typed;
  }
);

function throwNoBignumber(x: unknown): never {
  throw new Error(`Cannot convert value ${x} into a BigNumber: no class 'BigNumber' provided`);
}

function throwNoComplex(x: unknown): never {
  throw new Error(`Cannot convert value ${x} into a Complex number: no class 'Complex' provided`);
}

function throwNoMatrix(): never {
  throw new Error("Cannot convert array into a Matrix: no class 'DenseMatrix' provided");
}

function throwNoFraction(x: unknown): never {
  throw new Error(`Cannot convert value ${x} into a Fraction, no class 'Fraction' provided.`);
}
