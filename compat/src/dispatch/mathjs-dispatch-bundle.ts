/**
 * mathjs 15.3.0 dispatch for the arithmetic and bitwise functions (#1787).
 *
 * mathjs builds each of these functions from a factory with a table of typed
 * signatures; which signature a call takes, which conversion it applies and which
 * error it throws all follow from that table. The functions package ships those
 * factories. This module instantiates them once per compat instance, with the
 * classes of that instance, and puts the result on the instance, so every operand
 * combination takes the path it takes in mathjs.
 */
import {
  copyDispatchProperties,
  defineLazyTypedSurface,
  setFunctionMetadata,
} from '../function-metadata.js';
import { toMathjsError } from '../errors/error-mapping.js';
import { isBigNumber } from '@danielsimonjr/mathts-core';
import { keepsUnaryBigNumberOwner } from '../bignumber/bignumber.js';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { isDenseMatrix, isSparseMatrix } from '@danielsimonjr/mathts-matrix';
import type { InstanceConfigScope } from '../bignumber/compat-bignumber-instance.js';
import { isBigNumberLike } from '../parity/mathjs-parity-g02.js';
import {
  BINARY_NUMBER_FAST_PATH,
  registerBinaryNumberFastPath,
  UNARY_NUMBER_FAST_PATH,
  type UnaryNumberFastPath,
} from './number-fast-path.js';
import { editSignatureTable, type SignatureContext } from './mathjs-dispatch-signatures.js';
import { installMathjsFactoryTypedErrors } from '../errors/mathjs-typed-errors.js';

/**
 * The 45 arithmetic and bitwise functions of mathjs that the instance builds from the mathjs
 * factories. Four of them (`multiply`, `divide`, `pow`, `norm`) are functions of the mathjs
 * linear-algebra scope (`linear-algebra/`, #1791): the instance takes those from there, and
 * the bundle builds them only as dependencies of its own functions.
 */
export const MATHJS_DISPATCH_NAMES: readonly string[] = [
  'add',
  'subtract',
  'multiply',
  'divide',
  'mod',
  'pow',
  'sqrt',
  'cbrt',
  'nthRoot',
  'exp',
  'expm1',
  'log',
  'log2',
  'log10',
  'log1p',
  'abs',
  'sign',
  'square',
  'cube',
  'unaryMinus',
  'unaryPlus',
  'ceil',
  'floor',
  'fix',
  'round',
  'gcd',
  'lcm',
  'xgcd',
  'invmod',
  'hypot',
  'norm',
  'dotMultiply',
  'dotDivide',
  'dotPow',
  'addScalar',
  'subtractScalar',
  'multiplyScalar',
  'divideScalar',
  'bitAnd',
  'bitOr',
  'bitXor',
  'bitNot',
  'leftShift',
  'rightArithShift',
  'rightLogShift',
];

/** The classes that the bundle takes from the instance instead of building its own. */
const INSTANCE_CLASS_NAMES: readonly string[] = [
  'BigNumber',
  'Complex',
  'Fraction',
  'Matrix',
  'DenseMatrix',
  'SparseMatrix',
  'ImmutableDenseMatrix',
  'Unit',
  'Range',
  'Index',
  'FibonacciHeap',
  'Spa',
  'ResultSet',
];

interface FactoryLike {
  (scope: Record<string, unknown>): unknown;
  isFactory?: boolean;
  fn?: string;
  dependencies?: string[];
}

function isFactoryLike(value: unknown): value is FactoryLike & { fn: string } {
  return (
    typeof value === 'function' &&
    (value as FactoryLike).isFactory === true &&
    typeof (value as FactoryLike).fn === 'string'
  );
}

/**
 * Build the functions of {@link MATHJS_DISPATCH_NAMES} for one instance.
 *
 * @param instance - The compat instance; its classes become the classes of the bundle.
 * @param factories - Every `create*` factory of the package.
 * @param config - The config of the instance at this moment.
 * @returns The bundle, a factory-loaded instance.
 */
export function createMathjsDispatchBundle(
  instance: Record<string, unknown>,
  factories: Record<string, unknown>,
  config: Record<string, unknown>
): Record<string, unknown> {
  let bundle: Record<string, unknown> = {};
  const context: SignatureContext = {
    call: (name, ...args) => (bundle[name] as (...callArgs: unknown[]) => unknown)(...args),
    resolve: (name) => bundle[name],
    construct: (name, ...args) =>
      new (instance[name] as new (...constructArgs: unknown[]) => unknown)(...args),
    config: (key) => (bundle.config as () => Record<string, unknown>)()[key],
  };
  const selected: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(factories)) {
    if (!isFactoryLike(value)) continue;
    const instanceClass = INSTANCE_CLASS_NAMES.includes(value.fn) ? instance[value.fn] : undefined;
    if (typeof instanceClass === 'function') {
      selected[key] = factory_compatBridge.factory(value.fn, [], () => instanceClass, {
        isClass: true,
      });
    } else if (value.fn === 'typed') {
      selected[key] = factory_compatBridge.factory(
        'typed',
        value.dependencies ?? [],
        (scope: Record<string, unknown>) => mathjsTyped(value(scope), context)
      );
    } else {
      selected[key] = value;
    }
  }
  bundle = factory_compatBridge.tryCreateFactoryBundle(selected, config) as Record<string, unknown>;
  return bundle;
}

function mathjsTyped(typed: unknown, context: SignatureContext): unknown {
  installMathjsFactoryTypedErrors(typed);
  return new Proxy(typed as (...args: unknown[]) => unknown, {
    apply: (target, thisArg, args: unknown[]) =>
      Reflect.apply(target, thisArg, editSignatureTable(args, context)),
  });
}

type AnyFunction = (this: unknown, ...args: unknown[]) => unknown;

/** How a dispatch function brings values into the classes of its instance. */
export interface InstanceAdoption {
  /** A decimal of the decimal.js package as a BigNumber of the instance. */
  decimal(value: unknown): unknown;
  /** A result with the BigNumber and matrix classes of the instance. */
  result(value: unknown): unknown;
  /**
   * A matrix of the public MathTS matrix package as the compat matrix of the same data
   * and storage. mathjs has no such class, so no mathjs signature takes it; once
   * converted, the call takes the signature that mathjs takes for the same data (#1853).
   */
  matrix(value: unknown): unknown;
}

/**
 * The functions that pass a decimal of the decimal.js package on as it is: their
 * scalar signature calls its own arithmetic method, preserving constructor precision and
 * result ownership. Every other function converts such an operand to a
 * BigNumber of the instance first.
 */
const DECIMAL_JS_OPERAND_NAMES =
  /^(?:(?:add|subtract)(?:Scalar)?|(?:multiply|divide)Scalar|dot(?:Multiply|Divide)|exp|expm1|sqrt|cbrt|cube|square|log(?:1p|2|10))$/;

/**
 * The function that the instance exposes for one name of {@link MATHJS_DISPATCH_NAMES}.
 *
 * Two numbers take the number kernel of mathjs directly, and so does a lone number in the
 * real domain of `sqrt`, `abs`, `exp` and `log`. A matrix of the public MathTS
 * matrix package, which no mathjs signature describes, becomes the compat matrix of the
 * same data first (#1853). Every call goes to the typed function of the bundle. The result carries the
 * typed surface of that function (`name`, `signatures`, `toTex`, ...).
 *
 * The bundle is built on the first call that needs the typed function, or on the first
 * read of its typed surface: creating an instance does not pay for it.
 *
 * @param name - The function name.
 * @param resolveTyped - Returns the function of the bundle; it builds the bundle.
 * @param adopt - Gives operands and results the classes of the instance.
 * @param scope - The region in which the BigNumber class of the instance does not apply
 *   the config again; the bundle function has applied it.
 * @returns The function for the instance.
 */
export function createMathjsDispatchFunction(
  name: string,
  resolveTyped: () => unknown,
  adopt: InstanceAdoption,
  scope?: InstanceConfigScope
): unknown {
  const isSubtract = name === 'subtract';
  const unary: UnaryNumberFastPath | undefined = Object.hasOwn(UNARY_NUMBER_FAST_PATH, name)
    ? UNARY_NUMBER_FAST_PATH[name as keyof typeof UNARY_NUMBER_FAST_PATH]
    : undefined;
  const adoptDecimals = !DECIMAL_JS_OPERAND_NAMES.test(name);
  if (!adoptDecimals) scope = undefined;
  let typed: AnyFunction | undefined;
  const { front, add } = {
    front(this: unknown, a: unknown, b: unknown): unknown {
      const count = arguments.length;
      if (isSubtract && count === 2 && typeof a === 'number' && typeof b === 'number') {
        return a - b;
      }
      // #889: a lone number in the real domain is the Math function, as in mathjs.
      if (unary && count === 1 && typeof a === 'number' && unary.inReal(a)) {
        return unary.fastNumber(a);
      }
      return callTyped(this, arguments);
    },
    add(this: unknown, a: unknown, b: unknown): unknown {
      if (arguments.length === 2 && typeof a === 'number' && typeof b === 'number') {
        return a + b;
      }
      return callTyped(this, arguments);
    },
  };
  const entry = name === 'add' ? add : front;

  function callTyped(receiver: unknown, source: IArguments): unknown {
    const count = source.length;
    const args: unknown[] = new Array(count);
    for (let i = 0; i < count; i++) {
      const arg = source[i];
      args[i] = arg;
      if (typeof arg !== 'object' || arg === null) continue;
      // Bring native matrices, including those from a second package copy, into the instance.
      if (isDenseMatrix(arg) || isSparseMatrix(arg)) args[i] = adopt.matrix(arg);
      else if (adoptDecimals && isBigNumberLike(arg)) args[i] = adopt.decimal(arg);
    }
    const target = typed ?? materialize();
    let result: unknown;
    // Each BigNumber logarithm uses its operand's precision before binary division.
    const callScope =
      name === 'log' && count > 0 && count <= 2 && args.every(isBigNumber) ? undefined : scope;
    callScope?.enter();
    try {
      result = target.apply(receiver, args);
    } catch (error) {
      throw isSubtract ? toMathjsError(error) : error;
    } finally {
      callScope?.exit();
    }
    if (typeof result !== 'object' || result === null) return result;
    return keepsUnaryBigNumberOwner(args, result) ? result : adopt.result(result);
  }

  /** Build the typed function and give the front its own properties. */
  function materialize(): AnyFunction {
    const resolved = resolveTyped() as AnyFunction;
    typed = resolved;
    copyDispatchProperties(entry, resolved);
    return resolved;
  }

  setFunctionMetadata(entry, 'name', name);
  defineLazyTypedSurface(entry, materialize);
  // The entry computes two numbers itself (above); a wrapper of it may do the same (#2757).
  if (Object.hasOwn(BINARY_NUMBER_FAST_PATH, name)) {
    registerBinaryNumberFastPath(
      entry,
      BINARY_NUMBER_FAST_PATH[name as keyof typeof BINARY_NUMBER_FAST_PATH]
    );
  }
  return entry;
}
