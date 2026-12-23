/**
 * The mathjs dispatch kernel of one compat instance (#1788).
 *
 * mathjs builds each function from a factory, on one typed-function registry that
 * holds the mathjs types in the mathjs order and the mathjs conversions. The result
 * of a call, and the error of a call that has no signature, both follow from that
 * registry. The native typed functions keep their own registry (other types, other
 * conversions, other fast paths), so a wrapper around them cannot give the mathjs
 * answer for every pair of types.
 *
 * The kernel therefore builds the functions that compat needs from the activated
 * mathjs factories of `@danielsimonjr/mathts-functions` (the same factories that
 * `create(factories)` loads), on a registry made by the `typed` factory with the
 * classes of this instance and the live config of this instance. A dependency is
 * resolved by name and built once, on first use.
 */
import { defineLazyTypedSurface, setFunctionShape } from '../function-metadata.js';
import { isFactoryWithDependencies } from '../instance/create-factory-validation.js';
import type { CompatConfig } from '../types/config-types.js';
import type { KernelResolver } from '../types/compat-types.js';
import * as factoryExports from '../factories/all-factories.js';
import { isCompatWrappedMatrix } from '../matrix/compat-matrix-ownership.js';
import { promoteToCompatMatrix } from '../matrix/compat-matrix-promotion.js';
import { toCompatComplex } from '../complex/complex-prototype.js';
import { createTyped as createCompatibilityTyped } from '../linear-algebra/typed.js';
import { isCompatFractionValue } from '../fraction/fraction-class.js';

/** A mathjs factory: its function name, its dependency names and its constructor. */
export type KernelFactory = ((deps: Record<string, unknown>) => unknown) & {
  fn: string;
  dependencies: readonly string[];
};

/**
 * The factory of each function name. The export `create<Name>` wins over a second
 * factory of the same function (a `createCompat...` or `createSelected...` variant).
 */
const FACTORY_BY_FUNCTION: ReadonlyMap<string, KernelFactory> = (() => {
  const byFunction = new Map<string, KernelFactory>();
  const canonical = new Set<string>();
  for (const [exportName, value] of Object.entries(factoryExports)) {
    if (!isFactoryWithDependencies(value)) continue;
    const name = value.fn;
    const isCanonical = exportName.toLowerCase() === 'create' + name.toLowerCase();
    if (!byFunction.has(name) || (isCanonical && !canonical.has(name))) {
      byFunction.set(name, value);
      if (isCanonical) canonical.add(name);
    }
  }
  return byFunction;
})();

/**
 * The `identifier` type test of mathjs 15.3.0. Its source is
 * `s => isString && /^\p{L}[\p{L}\d]*$/u.test(s)`: `isString` is a function there and
 * always truthy, so the test is the regular expression on the value converted to a
 * string. `null`, `undefined`, `true`, `NaN` and `Infinity` therefore are identifiers
 * too, and a mismatch error names them as `identifier | null`. The native registry
 * tests for a string first; the kernel needs the mathjs test.
 */
function compatIdentifierTest(value: unknown): boolean {
  // The conversion to a string is the one of `RegExp.prototype.test`; it throws for a
  // symbol and for an object without a primitive value, as in mathjs.
  return /^\p{L}[\p{L}\d]*$/u.test(value as string);
}

/** The part of a typed-function registry that the kernel changes. */
interface TypeRegistry {
  _findType(name: string): {
    test: (value: unknown) => boolean;
    conversionsTo?: { from: string; convert: (value: unknown) => unknown }[];
  };
  removeConversion(conversion: {
    from: string;
    to: string;
    convert: (value: unknown) => unknown;
  }): void;
}

/**
 * Remove the implicit Fraction to number conversion of the `typed` factory. mathjs
 * 15.3.0 has none: a function without a Fraction signature rejects a Fraction there
 * (`quantileSeq(data, 0.5, fraction(1))` throws), and the conversion indices of the
 * kernel then equal those of mathjs, which its dispatch order reads (see
 * `dispatch-order.ts`). The native package keeps it (`createMathjsDispatchTyped`
 * of `@danielsimonjr/mathts-functions` removes it the same way).
 */
function removeFractionToNumber(typed: TypeRegistry): void {
  const existing = typed._findType('number').conversionsTo?.find((c) => c.from === 'Fraction');
  if (existing !== undefined) {
    typed.removeConversion({ from: 'Fraction', to: 'number', convert: existing.convert });
  }
}

/** The classes and the config that every kernel function of one instance shares. */
export interface KernelSeed {
  config: CompatConfig;
  BigNumber: unknown;
  Complex: unknown;
  Fraction: unknown;
  DenseMatrix: unknown;
  SparseMatrix: unknown;
  Unit: unknown;
}

export type { KernelResolver } from '../types/compat-types.js';

const COMPAT_TYPED_FUNCTIONS = new Set([
  'larger',
  'largerEq',
  'smaller',
  'smallerEq',
  'bellNumbers',
  'catalan',
  'stirlingS2',
  'combinations',
  'composition',
  'multinomial',
]);

/**
 * Create the kernel of one instance.
 *
 * @param seed - The classes of the instance and its config object. The config is read
 *   at call time, so a later `config()` of the instance applies to every function.
 * @param overrides - Functions that replace a factory of the same name: each gets the
 *   resolver and returns the function. compat passes its mathjs 15.3.0 statistics here.
 * @returns The resolver. A name with no factory and no override resolves to `undefined`,
 *   which is what a mathjs factory receives for a missing optional dependency.
 */
export function createCompatKernel(
  seed: KernelSeed,
  overrides: Readonly<Record<string, (resolve: KernelResolver) => unknown>> = {}
): KernelResolver {
  const made = new Map<string, unknown>(Object.entries(seed));
  const building = new Set<string>();
  let compatTyped: unknown;

  const resolve: KernelResolver = (dependency) => {
    const name = dependency.startsWith('?') ? dependency.slice(1) : dependency;
    if (made.has(name)) return made.get(name);
    if (building.has(name)) {
      throw new Error(`mathjs kernel: circular dependency on "${name}"`);
    }
    building.add(name);
    try {
      let value: unknown;
      const override = Object.hasOwn(overrides, name) ? overrides[name] : undefined;
      const factory = FACTORY_BY_FUNCTION.get(name);
      if (override !== undefined) {
        value = override(resolve);
      } else if (factory !== undefined) {
        const deps: Record<string, unknown> = {};
        for (const dep of factory.dependencies) {
          const dependencyName = dep.startsWith('?') ? dep.slice(1) : dep;
          // Match MathJS signature ordering and implicit conversions for these factories.
          deps[dependencyName] =
            dependencyName === 'typed' && COMPAT_TYPED_FUNCTIONS.has(name)
              ? (compatTyped ??= createCompatibilityTyped({ ...seed }))
              : resolve(dep);
        }
        if (name === 'multinomial') {
          const isInteger = deps.isInteger as (value: unknown) => boolean;
          const isNegative = deps.isNegative as (value: unknown) => boolean;
          deps.isInteger = (value: unknown) =>
            isCompatFractionValue(value) ? value.d === 1n : isInteger(value);
          deps.isNegative = (value: unknown) =>
            isCompatFractionValue(value) ? value.s * value.n < 0n : isNegative(value);
        }
        value = factory(deps);
        if (name === 'stirlingS2') {
          const fn = value as {
            signatures: Record<string, unknown>;
            _typedFunctionData: { signatureMap: Map<string, unknown> };
          };
          // The registry's dispatch order includes conversion signatures; expose only exact handlers.
          const keys = [...fn._typedFunctionData.signatureMap.keys()].filter((key) =>
            Object.hasOwn(fn.signatures, key)
          );
          fn.signatures = Object.fromEntries(keys.map((key) => [key, fn.signatures[key]]));
        }
        if (name === 'typed') {
          // typed-function has no call that replaces the test of a type. `_findType`
          // returns the registry's own record, and each typed function reads the test
          // when it is created, so the change is made before any function exists.
          (value as TypeRegistry)._findType('identifier').test = compatIdentifierTest;
          removeFractionToNumber(value as TypeRegistry);
        }
      }
      made.set(name, value);
      return value;
    } finally {
      building.delete(name);
    }
  };
  return resolve;
}

type AnyFunction = (...args: unknown[]) => unknown;

/** What a kernel function of an instance needs besides the kernel itself. */
export interface KernelBinding {
  /** The kernel of the instance; called on the first use of any bound function. */
  kernel: () => KernelResolver;
  /** Converts a foreign argument (a value of another copy of the classes) to the instance's. */
  convert: (value: unknown) => unknown;
  /** Runs a call in the config scope of the instance and maps a native error class. */
  scope: (run: () => unknown) => unknown;
  /**
   * Makes a result a value of the instance: a factory that builds a BigNumber itself
   * (`compare` of two BigNumbers) uses the class of the package, not of the instance.
   */
  result: (value: unknown) => unknown;
}

/**
 * The instance function of a kernel function. The kernel function is resolved on the
 * first call, so an instance that never compares or reduces builds nothing.
 *
 * @param name - The mathjs function name.
 * @param binding - The kernel, the argument conversion and the call scope.
 * @param surface - The native callable for inherited metadata and float-buffer quantiles.
 */
export function bindKernelFunction(
  name: string,
  binding: KernelBinding,
  surface: unknown
): AnyFunction {
  let target: AnyFunction | undefined;
  const resolve = () => (target ??= binding.kernel()(name) as AnyFunction);
  const call: AnyFunction = (...args) => {
    // Float buffers are a MathTS extension. Keep their numeric path outside the MathJS table.
    const fn =
      name === 'quantileSeq' && (args[0] instanceof Float32Array || args[0] instanceof Float64Array)
        ? (surface as AnyFunction)
        : resolve();
    const converted = args.map(binding.convert);
    const value = binding.scope(() => fn(...converted));
    return typeof value === 'object' && value !== null ? binding.result(value) : value;
  };
  setFunctionShape(call, name, 2);
  if (
    /^(?:bellNumbers|catalan|stirlingS2|compareText|composition|cumsum|equalText|i?fft|mad|max|mean|median|min|mode|num|den|prod|quantileSeq|std|sum|variance|(?:larger|smaller)(?:Eq)?|unequal)$/.test(
      name
    )
  ) {
    defineLazyTypedSurface(call, resolve);
  } else if (name === 'corr') {
    defineLazyTypedSurface(call, () => {
      const fn = resolve();
      const signatures = Reflect.get(fn, 'signatures');
      return {
        signatures: {
          'Array,Array': signatures['Array,Array'],
          'Matrix,Matrix': signatures['Matrix,Matrix'],
        },
        _typedFunctionData: Reflect.get(fn, '_typedFunctionData'),
      };
    });
  } else if (typeof surface === 'function') {
    for (const key of Reflect.ownKeys(surface)) {
      if (key === 'prototype' || Object.hasOwn(call, key)) continue;
      const descriptor = Object.getOwnPropertyDescriptor(surface, key);
      if (descriptor?.configurable) Object.defineProperty(call, key, descriptor);
    }
  }
  return call;
}

/**
 * The argument conversion of a kernel function. A primitive and a matrix of this
 * package pass through unchanged. A matrix of another copy (a mathjs matrix, a native
 * bridge matrix) becomes the compat matrix of the same storage, whose `create` and
 * `map` the mathjs factories call. Every other object, and the entries of an Array, go
 * through the shared foreign-scalar converter. An Array of primitives is not copied.
 *
 * @param convertScalar - The foreign-scalar converter of the package.
 */
export function createKernelArgumentConverter(
  convertScalar: (value: unknown) => unknown
): (value: unknown) => unknown {
  // The foreign-scalar converter builds a Complex of the core class; the instance class
  // is the compat one, whose `valueOf` is the complex.js text that `deepEqual` reads.
  const convertObject = (value: unknown): unknown => toCompatComplex(convertScalar(value));
  return (value) => {
    if (typeof value !== 'object' || value === null) return value;
    if (Array.isArray(value)) return holdsObject(value) ? convertObject(value) : value;
    if (isCompatWrappedMatrix(value)) return value;
    const promoted = promoteToCompatMatrix(value);
    return promoted === value ? convertObject(value) : promoted;
  };
}

/** True when an Array has an object at any depth: only an object can be a foreign value. */
function holdsObject(items: unknown[]): boolean {
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (typeof item === 'object' && item !== null) {
      if (!Array.isArray(item) || holdsObject(item)) return true;
    }
  }
  return false;
}

const BIGNUMBER_PARSE_FAILURE = /^BigNumber cannot parse '([\s\S]*)'$/;

/**
 * The error of a kernel call as mathjs words it. A string that is no number reaches
 * the BigNumber constructor when a statistic converts it (`sum('a')` with
 * `number: 'BigNumber'`). decimal.js, which mathjs uses, throws
 * `Error: [DecimalError] Invalid argument: a` there; the native BigNumber throws a
 * SyntaxError with its own text. Every other error is returned unchanged.
 */
export function toCompatKernelError(error: unknown): unknown {
  if (error instanceof SyntaxError) {
    const match = BIGNUMBER_PARSE_FAILURE.exec(error.message);
    if (match) return new Error(`[DecimalError] Invalid argument: ${match[1]}`);
  }
  return error;
}

/** The functions that every compat instance takes from its kernel. */
export const COMPAT_KERNEL_FUNCTION_NAMES = [
  'equal',
  'unequal',
  'equalScalar',
  'deepEqual',
  'compare',
  'compareNatural',
  'compareText',
  'equalText',
  'larger',
  'largerEq',
  'smaller',
  'smallerEq',
  'bellNumbers',
  'composition',
  'catalan',
  'stirlingS2',
  'multinomial',
  'min',
  'max',
  'sum',
  'prod',
  'mean',
  'median',
  'mode',
  'mad',
  'variance',
  'std',
  'cumsum',
  'quantileSeq',
  'corr',
  'fft',
  'ifft',
  'num',
  'den',
] as const;
