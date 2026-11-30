/**
 * The typed-function registry of the mathjs linear-algebra scope: mathjs 15.3.0
 * `core/function/typed.js`, ported statement for statement, on typed-function 4.2.1.
 *
 * mathjs 15.3.0 dispatches with typed-function 4.2.1. The registry of the native packages is
 * a fork (5.0 alpha): it builds the same dispatch, but the text of a type or arity error
 * differs, because 4.2.1 lists the expected types in the order of its expanded and sorted
 * signatures and reports every type test that the argument passes. The mathjs `identifier`
 * test, for one, is true for `undefined` (its guard `isString &&` names the function and never
 * calls it), so mathjs reports `actual: identifier | undefined`. A function of this scope is
 * built by the same library version with the same types and conversions in the same order, so
 * its errors are the errors of mathjs.
 *
 * typed-function 4.2.1 is bundled into the compat build (the package is a devDependency
 * under the name `typed-function-upstream`), as fraction.js is.
 */
import { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import { digits } from '@danielsimonjr/mathts-core/internal';
import typedFunction from 'typed-function-upstream';
import { factory, type LinalgFactory } from './types.js';

type Test = (value: unknown) => boolean;

interface TypeDefinition {
  name: string;
  test: Test;
}

interface Conversion {
  from: string;
  to: string;
  convert: (value: never) => unknown;
}

interface MismatchError extends TypeError {
  data: { category: string };
}

/** The members of typed-function 4.2.1 that the registry setup calls. */
interface UpstreamTyped {
  create(): UpstreamTyped;
  clear(): void;
  addTypes(types: TypeDefinition[]): void;
  addConversions(conversions: Conversion[]): void;
  createError(name: string, args: unknown[], signatures: { params: string }[]): MismatchError;
  onMismatch: (name: string, args: unknown[], signatures: { params: string }[]) => never;
}

interface TypedDependencies {
  BigNumber?: new (value: unknown) => unknown;
  Complex?: new (re: unknown, im?: number) => unknown;
  DenseMatrix?: new (data: unknown[]) => unknown;
  Fraction?: new (value: unknown) => { valueOf(): number };
}

const checks: Record<string, Test> = factory_compatBridge.checks as unknown as Record<string, Test>;

function throwNoBignumber(x: unknown): never {
  throw new Error(
    `Cannot convert value ${String(x)} into a BigNumber: no class 'BigNumber' provided`
  );
}

function throwNoComplex(x: unknown): never {
  throw new Error(
    `Cannot convert value ${String(x)} into a Complex number: no class 'Complex' provided`
  );
}

function throwNoMatrix(): never {
  throw new Error("Cannot convert array into a Matrix: no class 'DenseMatrix' provided");
}

function throwNoFraction(x: unknown): never {
  throw new Error(
    `Cannot convert value ${String(x)} into a Fraction, no class 'Fraction' provided.`
  );
}

/** The letter test of the mathjs `identifier` type. */
const IDENTIFIER = /^\p{L}[\p{L}\d]*$/u;

export const createTyped: LinalgFactory = /* #__PURE__ */ factory(
  'typed',
  ['?BigNumber', '?Complex', '?DenseMatrix', '?Fraction'],
  function createTyped({ BigNumber, Complex, DenseMatrix, Fraction }: TypedDependencies) {
    const typed = (typedFunction as UpstreamTyped).create();

    // define all types. The order of the types determines in which order function
    // arguments are type-checked (so for performance it's important to put the
    // most used types first).
    typed.clear();
    typed.addTypes([
      { name: 'number', test: checks.isNumber },
      { name: 'Complex', test: checks.isComplex },
      { name: 'BigNumber', test: checks.isBigNumber },
      { name: 'bigint', test: checks.isBigInt },
      { name: 'Fraction', test: checks.isFraction },
      { name: 'Unit', test: checks.isUnit },
      // The following type matches a valid variable name, i.e., an alphanumeric
      // string starting with an alphabetic character. It is used (at least)
      // in the definition of the derivative() function, as the argument telling
      // what to differentiate over must (currently) be a variable.
      // mathjs writes `isString && regexp.test(s)`: the guard is the function itself, which
      // is always truthy, so the test is the regular expression on the value as a string.
      { name: 'identifier', test: (s: unknown) => IDENTIFIER.test(s as string) },
      { name: 'string', test: checks.isString },
      { name: 'Chain', test: checks.isChain },
      { name: 'Array', test: checks.isArray },
      { name: 'Matrix', test: checks.isMatrix },
      { name: 'DenseMatrix', test: checks.isDenseMatrix },
      { name: 'SparseMatrix', test: checks.isSparseMatrix },
      { name: 'Range', test: checks.isRange },
      { name: 'Index', test: checks.isIndex },
      { name: 'boolean', test: checks.isBoolean },
      { name: 'ResultSet', test: checks.isResultSet },
      { name: 'Help', test: checks.isHelp },
      { name: 'function', test: checks.isFunction },
      { name: 'Date', test: checks.isDate },
      { name: 'RegExp', test: checks.isRegExp },
      { name: 'null', test: checks.isNull },
      { name: 'undefined', test: checks.isUndefined },

      { name: 'AccessorNode', test: checks.isAccessorNode },
      { name: 'ArrayNode', test: checks.isArrayNode },
      { name: 'AssignmentNode', test: checks.isAssignmentNode },
      { name: 'BlockNode', test: checks.isBlockNode },
      { name: 'ConditionalNode', test: checks.isConditionalNode },
      { name: 'ConstantNode', test: checks.isConstantNode },
      { name: 'FunctionNode', test: checks.isFunctionNode },
      { name: 'FunctionAssignmentNode', test: checks.isFunctionAssignmentNode },
      { name: 'IndexNode', test: checks.isIndexNode },
      { name: 'Node', test: checks.isNode },
      { name: 'ObjectNode', test: checks.isObjectNode },
      { name: 'OperatorNode', test: checks.isOperatorNode },
      { name: 'ParenthesisNode', test: checks.isParenthesisNode },
      { name: 'RangeNode', test: checks.isRangeNode },
      { name: 'RelationalNode', test: checks.isRelationalNode },
      { name: 'SymbolNode', test: checks.isSymbolNode },

      { name: 'Map', test: checks.isMap },
      { name: 'Object', test: checks.isObject }, // order 'Object' last, it matches on other classes too
    ]);

    typed.addConversions([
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
        convert: function (x: { toNumber(): number }) {
          if (!Complex) {
            throwNoComplex(x);
          }

          return new Complex(x.toNumber(), 0);
        },
      },
      {
        from: 'bigint',
        to: 'number',
        convert: function (x: bigint) {
          if (x > Number.MAX_SAFE_INTEGER) {
            throw new TypeError(
              'Cannot implicitly convert bigint to number: ' +
                'value exceeds the max safe integer value (value: ' +
                x +
                ')'
            );
          }
          if (x < Number.MIN_SAFE_INTEGER) {
            throw new TypeError(
              'Cannot implicitly convert bigint to number: ' +
                'value is below the min safe integer value (value: ' +
                x +
                ')'
            );
          }

          return Number(x);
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
        convert: function (x: { valueOf(): number }) {
          if (!Complex) {
            throwNoComplex(x);
          }

          return new Complex(x.valueOf(), 0);
        },
      },
      {
        from: 'number',
        to: 'Fraction',
        convert: function (x: number) {
          if (!Fraction) {
            throwNoFraction(x);
          }

          const f = new Fraction(x);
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
      {
        // FIXME: add conversion from Fraction to number, for example for `sqrt(fraction(1,3))`
        //  from: 'Fraction',
        //  to: 'number',
        //  convert: function (x) {
        //    return x.valueOf()
        //  }
        // }, {
        from: 'string',
        to: 'number',
        convert: function (x: string) {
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
        convert: function (x: string) {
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
        convert: function (x: boolean) {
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
        convert: function (x: boolean) {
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
        convert: function (x: boolean) {
          return String(x);
        },
      },
      {
        from: 'Array',
        to: 'Matrix',
        convert: function (array: unknown[]) {
          if (!DenseMatrix) {
            throwNoMatrix();
          }

          return new DenseMatrix(array);
        },
      },
      {
        from: 'Matrix',
        to: 'Array',
        convert: function (matrix: { valueOf(): unknown }) {
          return matrix.valueOf();
        },
      },
    ]);

    // Provide a suggestion on how to call a function elementwise
    // This was added primarily as guidance for the v10 -> v11 transition,
    // and could potentially be removed in the future if it no longer seems
    // to be helpful.
    typed.onMismatch = (name, args, signatures) => {
      const usualError = typed.createError(name, args, signatures);
      if (
        ['wrongType', 'mismatch'].includes(usualError.data.category) &&
        args.length === 1 &&
        checks.isCollection(args[0]) &&
        // check if the function can be unary:
        signatures.some((sig) => !sig.params.includes(','))
      ) {
        const err = new TypeError(
          `Function '${name}' doesn't apply to matrices. To call it ` +
            `elementwise on a matrix 'M', try 'map(M, ${name})'.`
        ) as MismatchError;
        err.data = usualError.data;
        throw err;
      }
      throw usualError;
    };

    return typed;
  }
);
