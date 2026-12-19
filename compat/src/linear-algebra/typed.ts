import { matrixHintMessage } from '../errors/typed-errors.js';
import { FRACTION_TO_BIGNUMBER_ERROR } from '../fraction/fraction-conversion-diagnostic.js';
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
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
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

/**
 * mathjs names the four classes as optional dependencies (`?BigNumber`, ...) for a custom
 * bundle without them, and each conversion throws "no class ... provided" when its class is
 * missing. The scope of this port always has the four classes, so those checks are not ported.
 */
interface TypedDependencies {
  BigNumber: new (value: unknown) => unknown;
  Complex: new (re: unknown, im?: number) => unknown;
  DenseMatrix: new (data: unknown[]) => unknown;
  Fraction: new (value: unknown) => { valueOf(): number };
}

const checks: Record<string, Test> = factory_compatBridge.checks as unknown as Record<string, Test>;

/** The letter test of the mathjs `identifier` type. */
const IDENTIFIER = /^\p{L}[\p{L}\d]*$/u;

/** Convert a bigint without silently rounding it at an implicit conversion boundary. */
export function mathjsBigintToNumber(value: bigint): number {
  if (value > Number.MAX_SAFE_INTEGER) {
    throw new TypeError(
      `Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: ${value})`
    );
  }
  if (value < Number.MIN_SAFE_INTEGER) {
    throw new TypeError(
      `Cannot implicitly convert bigint to number: value is below the min safe integer value (value: ${value})`
    );
  }
  return Number(value);
}

export const createTyped: LinalgFactory = /* #__PURE__ */ factory(
  'typed',
  ['BigNumber', 'Complex', 'DenseMatrix', 'Fraction'],
  function createTyped({ BigNumber, Complex, DenseMatrix, Fraction }: TypedDependencies) {
    const typed = (typedFunction as UpstreamTyped).create();

    // define all types. The order of the types determines in which order function
    // arguments are type-checked (so for performance it's important to put the
    // most used types first).
    typed.clear();
    // Preserve dispatch priority. Object matches other classes and must come last.
    const names = [
      'number',
      'Complex',
      'BigNumber',
      'bigint',
      'Fraction',
      'Unit',
      'identifier',
      'string',
      'Chain',
      'Array',
      'Matrix',
      'DenseMatrix',
      'SparseMatrix',
      'Range',
      'Index',
      'boolean',
      'ResultSet',
      'Help',
      'function',
      'Date',
      'RegExp',
      'null',
      'undefined',
      'AccessorNode',
      'ArrayNode',
      'AssignmentNode',
      'BlockNode',
      'ConditionalNode',
      'ConstantNode',
      'FunctionNode',
      'FunctionAssignmentNode',
      'IndexNode',
      'Node',
      'ObjectNode',
      'OperatorNode',
      'ParenthesisNode',
      'RangeNode',
      'RelationalNode',
      'SymbolNode',
      'Map',
      'Object',
    ];
    typed.addTypes(
      names.map((name) => {
        // mathjs tests the string representation even for non-string identifiers.
        if (name === 'identifier')
          return { name, test: (s: unknown) => IDENTIFIER.test(s as string) };
        const suffix = name === 'bigint' ? 'BigInt' : name[0].toUpperCase() + name.slice(1);
        return { name, test: checks['is' + suffix] };
      })
    );

    typed.addConversions([
      {
        from: 'number',
        to: 'BigNumber',
        convert: function (x: number) {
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
          return new Complex(x, 0);
        },
      },
      {
        from: 'BigNumber',
        to: 'Complex',
        convert: function (x: { toNumber(): number }) {
          return new Complex(x.toNumber(), 0);
        },
      },
      {
        from: 'bigint',
        to: 'number',
        convert: mathjsBigintToNumber,
      },
      {
        from: 'bigint',
        to: 'BigNumber',
        convert: function (x: bigint) {
          return new BigNumber(x.toString());
        },
      },
      {
        from: 'bigint',
        to: 'Fraction',
        convert: function (x: bigint) {
          return new Fraction(x);
        },
      },
      {
        from: 'Fraction',
        to: 'BigNumber',
        convert: function (_x: unknown) {
          throw new TypeError(FRACTION_TO_BIGNUMBER_ERROR);
        },
      },
      {
        from: 'Fraction',
        to: 'Complex',
        convert: function (x: { valueOf(): number }) {
          return new Complex(x.valueOf(), 0);
        },
      },
      {
        from: 'number',
        to: 'Fraction',
        convert: function (x: number) {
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
        const err = new TypeError(matrixHintMessage(name)) as MismatchError;
        err.data = usualError.data;
        throw err;
      }
      throw usualError;
    };

    return typed;
  }
);
