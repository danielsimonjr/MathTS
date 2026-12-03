import { createConcatForShim } from './compat-concat-typed.js';
/**
 * @danielsimonjr/mathts-compat - mathjs Compatibility Layer
 *
 * Provides a mathjs-compatible API for gradual migration to MathTS.
 *
 * @example
 * ```typescript
 * import { create, all } from '@danielsimonjr/mathts-compat';
 * const math = create(all);
 *
 * // Use mathjs-style API
 * math.add(1, 2);
 * math.complex(3, 4);
 * math.matrix([[1,2],[3,4]]);
 * ```
 *
 * @packageDocumentation
 */

import { compatTo } from './compat-unit-conversion.js';
import {
  namedCompatMatrixFromColumns,
  namedCompatMatrixFromRows,
} from './named-matrix-builders.js';
import { compatMatrixConstructors, instanceSymbols } from './instance-symbols.js';
import { compatPartitionSelect } from './compat-partition-select.js';
import { compatFlatten } from './compat-flatten.js';
import { setCompatSparseBignumberFactory } from './compat-sparse-matrix.js';
import { lazyDefaultObject } from './lazy-default-object.js';
import * as allFactories from './all-factories.js';
import { isBigNumberLike } from './foreign-decimal.js';
import { toMathjsTypedError, type TypedErrorBoundaryOptions } from './mathjs-typed-errors.js';
import {
  MATHJS_DISPATCH_NAMES,
  createMathjsDispatchBundle,
  createMathjsDispatchFunction,
} from './mathjs-dispatch-bundle.js';
import { shims } from './shims-namespace.js';
import {
  BigNumber as CompatBigNumberCtor,
  compatDecimalResult,
  createCompatBignumberShim,
  promoteBooleanScalarsForBigNumber,
  type CompatDecimalBigNumberCtor,
} from './bignumber.js';
import {
  instanceConfigScope,
  createCompatDiag,
  createInstanceBigNumberClass,
  normalizeCompatRangeResult,
} from './compat-bignumber-instance.js';
import {
  createCompatMap,
  createCompatMatrixFromFunction,
  createCompatRangeDispatch,
  createCompatReshape,
  guardCompatRangeZeroStep,
  normalizeCompatRotationMatrix,
} from './mathjs-parity-1785-surfaces.js';
import { TRANSFORM_KEYS } from './g13-transforms.js';
import { configuredMathjsConstant } from './instance-constants.js';
import { applyG08CompatOverrides } from './g08-inverse-hyperbolic-compat.js';
import { createCompatAtan2 } from './compat-atan2-sparse.js';
import { createCompatTrigOverrides } from './compat-trig-overrides.js';
import { compatFreqz, compatZpk2tf } from './compat-signal-factories.js';
import { MATHJS_PARITY_NAMES } from './parity-names.generated.js';
import { COMPAT_INTERNAL_NAMES, type CompatInternalName } from './internal-names.generated.js';
import { createPrototypeLevels, definePrototypeAccessor } from './instance-layout.js';
import { UNARY_NUMBER_FAST_PATH, type UnaryNumberFastPath } from './unary-fast-path.js';
import { chainTypedFromInstance, createChain } from './chain-create.js';
import {
  normalizeInstanceFormatOptions,
  wrapParseNodeForCompatToString,
} from './fraction-format-parity.js';
import { CompatComplexBase, toCompatComplex } from './mathjs-complex-prototype.js';
import { compatConstantReaders, type CompatConstantName } from './instance-constants.js';
import { assertNoNullImport } from './create-factory-validation.js';
import type {
  BigNumber as ConfiguredBigNumber,
  Complex,
  UnitInstance,
} from '@danielsimonjr/mathts-core';
import {
  BigNumber as NativeBigNumber,
  Complex as CompatComplex,
  isBigNumber,
  isFraction as isCoreFraction,
} from '@danielsimonjr/mathts-core';
import {
  isMathjsFraction,
  mathjsFractionClass,
  type MathjsFraction,
} from './mathjs-fraction-class.js';
import {
  wireMathjsInstanceApi,
  type CompatExpressionLayers,
  type WiredCompatInstance,
} from './instance-api.js';
import {
  applyMathjsErrorBoundaries,
  applySelectedBundleErrorBoundaries,
  runWithMathjsErrors,
  toMathjsError,
  withMathjsErrors,
} from './error-mapping.js';
import { bindInstanceSerialization } from './serialization.js';
import { parseMathjsNumberLiteral } from './mathjs-number-literal.js';
import { wrapCompatUnitSources } from './mathjs-unit.js';
import { patchCompatUnitDenormalize } from './patch-unit-denormalize.js';
import { createG07LogicalParity } from './g07-logical-parity.js';
import { createCompatBernoulli } from './mathjs-parity-g06.js';
import {
  compatLinalg,
  isNativeMatrix,
  LINALG_NAMES,
  mapLinalgResult,
  promoteMatrixResult,
} from './mathjs-linalg/index.js';
import { namedCompatNthRoots } from './complex-results.js';
import { namedCompatAcosh, namedCompatAsech } from './named-complex-trig.js';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import {
  createCompatArg,
  createCompatErfExpression,
  createCompatGammaBigNumberGuard,
  keepSurface,
  createForeignScalarConverter,
  FRACTION_TO_BIGNUMBER_ERROR,
  withConvertedScalars,
  withCountBoolean,
  withFixedArity,
  withIdentityValidation,
  withFractionRejection,
} from './mathjs-parity-g02.js';
import {
  bindCompatMatrixPromotion,
  inheritMatrixDatatype,
  isCompatWrappedMatrix,
  adoptCompatMatrix,
  promoteToCompatMatrix,
} from './compat-matrix-model.js';
import {
  createCompatNumeric,
  createCompatRandomInstance,
  withMatrixMapHintOnUnary,
} from './mathjs-parity-errors.js';
import { isComplex } from '@danielsimonjr/mathts-core';
import { createCompatSubsetG09, installG09BridgeMatrixSubsetPatch } from './mathjs-parity-g09.js';
import { bindMathjsFactorySetSource } from './mathjs-parity-set.js';
import { createSymbolicAlgebra, registerNodesOnlySimplifyConstant } from './symbolic-algebra.js';
import { rebuildWithNodeClasses } from './compat-node-rebuild.js';
import { compatMathjsSolveODE } from './mathjs-parity-g05.js';
import { createCompatGeometry } from './mathjs-geometry-parity.js';
import {
  bindDefaultInstanceSource,
  moduleDefaults,
  Chain,
  chain,
  compile,
  config,
  evaluate,
  parse,
  parser,
  pickRandom,
  random,
  randomInt,
  typed,
  docs,
  compareText as namedCompareText,
  combinations as namedCombinations,
  combinationsWithRep as namedCombinationsWithRep,
  equalText as namedEqualText,
  bin as namedBin,
  oct as namedOct,
  hex as namedHex,
  format as namedFormat,
  lgamma as namedLgamma,
  permutations as namedPermutations,
  print as namedPrint,
  setUnion as namedSetUnion,
  setCartesian as namedSetCartesian,
  setDifference as namedSetDifference,
  setDistinct as namedSetDistinct,
  setIntersect as namedSetIntersect,
  setIsSubset as namedSetIsSubset,
  setMultiplicity as namedSetMultiplicity,
  setPowerset as namedSetPowerset,
  setSize as namedSetSize,
  setSymDifference as namedSetSymDifference,
  toBest as namedToBest,
  string as namedCompatString,
  g18InstanceOverrides,
  zeta as namedZeta,
  defaultInstanceMember,
} from './named-instance-exports.js';
import type { NamedXgcd } from './named-instance-exports.js';
import { namedRange } from './named-dispatch-exports.js';
import {
  MATHJS_KERNEL_FUNCTION_NAMES,
  bindKernelFunction,
  createKernelArgumentConverter,
  createMathjsKernel,
  toMathjsKernelError,
  type KernelBinding,
  type KernelResolver,
} from './mathjs-kernel.js';
import { mathjsStatisticsOverrides } from './mathjs-statistics.js';
import { sharedKernelFunction } from './mathjs-shared-kernel.js';
import { bindSparseCellZeroTest } from './sparse-structural-zero.js';
import {
  withSparseConstructorTolerance,
  withSparseFactoryTolerance,
} from './compat-sparse-construction.js';

// =============================================================================
// Configuration
// =============================================================================

import type { MathJSConfig, FunctionsRuntimeConfig as RuntimeConfig } from './config-types.js';

export type { MathJSConfig } from './config-types.js';

/**
 * Default configuration
 */
const defaultConfig: MathJSConfig = {
  precision: 64,
  matrix: 'Matrix',
  number: 'number',
  // No `epsilon` key (#1788): mathjs 15.3.0 has none in its config, and `config()` reads a
  // given `epsilon` as the deprecated way to set `relTol` and `absTol`. With a default
  // `epsilon` here, `math.config(math.config())` (save and restore) reset both tolerances
  // to the default and printed the deprecation warning.
  randomSeed: null,
};

/** Read the native settings that provide defaults for a compatibility instance. */
function readCompatibilityDefaults(): MathJSConfig {
  const defaults: MathJSConfig = { ...mathFunctions.config(), ...defaultConfig };
  // Include native-only settings only when the caller explicitly supplies them.
  delete defaults.deterministic;
  return defaults;
}

/** BigNumber ctor used for promotion in instance-scoped wrappers (#1780). */
/** When false, wrapped calls skip `runWithConfig` (instance config unchanged since create). */
function instanceConfigUsesOverlay(current: MathJSConfig, baseline: MathJSConfig): boolean {
  const keys = new Set([...Object.keys(baseline), ...Object.keys(current)]) as Set<
    keyof MathJSConfig
  >;
  for (const key of keys) {
    const a = current[key];
    const b = baseline[key];
    if (a !== b && !(a === undefined && b === undefined)) {
      return true;
    }
  }
  return false;
}

// =============================================================================
// Math Instance
// =============================================================================

const fullFactoryBundle = Symbol.for('mathts.compat.all');

/** The complete mathjs factory bundle, identifiable across installed package copies. */
const all: typeof allFactories = Object.freeze(
  Object.assign(
    Object.defineProperty(Object.create(null), fullFactoryBundle, { value: true }),
    allFactories
  )
);

type CompatFactoryInput = Record<string, unknown> | readonly unknown[];
type CompatInstanceCreateInput = CompatFactoryInput | Partial<MathJSConfig>;

/**
 * MathTS instance with mathjs-compatible API
 */
interface MathInstanceOverrides {
  /** Fluent chain: `math.chain(x).add(3).done()`. */
  chain: ReturnType<typeof createChain>['chain'];
  /** Chain constructor bound to this instance. */
  Chain: ReturnType<typeof createChain>['Chain'];
  create: (input?: CompatInstanceCreateInput, options?: Partial<MathJSConfig>) => MathInstance;
  Parser: WiredCompatInstance['Parser'];
  on: WiredCompatInstance['on'];
  off: WiredCompatInstance['off'];
  once: WiredCompatInstance['once'];
  /** mathjs expression API: the transform functions and the mathWithTransform scope (#1572). */
  expression: CompatExpressionLayers;

  // Configuration
  config: ((newConfig?: Partial<MathJSConfig>) => MathJSConfig) &
    Omit<ReturnType<typeof mathFunctions.factory_compatBridge.configFactory>, never>;

  /** mathjs extension API — register functions visible to `evaluate`. */
  import: (
    functions: unknown,
    options?: { override?: boolean; silent?: boolean; wrap?: boolean }
  ) => void;
  /** mathjs typed-function dispatcher for custom overloads, with the whole `mathTyped` registry surface. */
  typed: WiredCompatInstance['typed'];
  /** Compile an expression or a collection of expressions in this instance. */
  compile: WiredCompatInstance['compile'];
  compileExpr: WiredCompatInstance['compile'];
  /** Evaluate an expression or a collection of expressions in this instance. */
  evaluate: WiredCompatInstance['evaluate'];
  reviver: (key: string, value: unknown) => unknown;
  replacer: (key: string, value: unknown) => unknown;
  subset: (...args: unknown[]) => unknown;
  index: (...args: unknown[]) => unknown;
  unit: typeof namedUnit;
  xgcd: NamedXgcd;

  // Type creation
  complex: typeof shims.complex;
  fraction: typeof shims.fraction;
  bignumber: typeof shims.bignumber;
  matrix: typeof shims.matrix;
  sparse: typeof shims.sparse;

  // Arithmetic
  add: typeof shims.add;
  subtract: typeof shims.subtract;
  multiply: typeof shims.multiply;
  divide: typeof shims.divide;
  pow: typeof shims.pow;
  compareText: typeof namedCompareText;
  equalText: typeof namedEqualText;
  toBest: typeof namedToBest;
  lgamma: typeof namedLgamma;
  sqrt: typeof shims.sqrt;
  abs: typeof shims.abs;
  exp: typeof shims.exp;
  log: typeof shims.log;

  // Trigonometry
  sin: typeof shims.sin;
  cos: typeof shims.cos;
  tan: typeof shims.tan;
  asin: typeof shims.asin;
  acos: typeof shims.acos;
  atan: typeof shims.atan;
  atan2: typeof shims.atan2;

  // Statistics
  sum: typeof shims.sum;
  mean: typeof shims.mean;
  std: typeof shims.std;
  variance: typeof shims.variance;
  min: typeof shims.min;
  max: typeof shims.max;

  // Number theory
  gcd: typeof shims.gcd;
  lcm: typeof shims.lcm;

  // Rounding
  round: typeof shims.round;
  floor: typeof shims.floor;
  ceil: typeof shims.ceil;

  // Complex-specific
  conj: typeof shims.conj;
  re: typeof shims.re;
  im: typeof shims.im;
  arg: typeof shims.arg;

  // Matrix-specific
  transpose: typeof shims.transpose;
  det: typeof shims.det;
  identity: typeof shims.identity;
  zeros: typeof mathFunctions.zeros;
  ones: typeof shims.ones;
  size: typeof mathFunctions.size;

  // Type checking
  isComplex: typeof shims.isComplex;
  isFraction: typeof shims.isFraction;
  isBigNumber: typeof shims.isBigNumber;
  isNumber: typeof shims.isNumber;
  isMatrix: typeof shims.isMatrix;

  // Constants
  i: typeof shims.i;
  pi: typeof shims.pi;
  e: typeof shims.e;
  phi: typeof shims.phi;
  tau: typeof shims.tau;
  LN2: typeof shims.LN2;
  LN10: typeof shims.LN10;
  LOG2E: typeof shims.LOG2E;
  LOG10E: typeof shims.LOG10E;
  SQRT2: typeof shims.SQRT2;
  SQRT1_2: typeof shims.SQRT1_2;
  Infinity: typeof shims.Infinity;
  NaN: typeof shims.NaN;
}

/**
 * The compat instance: every export of the functions namespace (`create(all)` surfaces
 * them all) except the internal names (#1216) with the compat-specific members above taking precedence. No index signature.
 */
export type MathInstance = Omit<
  typeof mathFunctions,
  | keyof MathInstanceOverrides
  | keyof typeof instanceSymbols
  | CompatInternalName
  | CompatConstantName
> &
  Omit<MathInstanceOverrides, CompatConstantName> &
  Omit<typeof instanceSymbols, CompatConstantName> &
  Record<CompatConstantName, number | ConfiguredBigNumber>;

/** The internal names of the functions namespace (#1216). */
const INTERNAL_NAMES: ReadonlySet<string> = new Set(COMPAT_INTERNAL_NAMES);

// G02 (#1550, #1583, #1588): the mathjs-shaped adapters, shared by the instance
// surface and the named exports.
const bridgeDenseProto = Object.getPrototypeOf(mathFunctions.matrix([[1]])) as object;
const bridgeSparseProto = Object.getPrototypeOf(mathFunctions.sparse([[0, 1]])) as object;
const isOwnBridgeMatrix = (x: unknown): boolean => {
  if (Array.isArray(x) || typeof x !== 'object' || x === null) return false;
  const proto = Object.getPrototypeOf(x);
  return proto === bridgeDenseProto || proto === bridgeSparseProto;
};
const convertForeignScalar = createForeignScalarConverter({
  FractionClass: mathjsFractionClass as unknown as new (
    n: bigint,
    d: bigint
  ) => import('@danielsimonjr/mathts-core').Fraction,
  BigNumberClass: CompatBigNumberCtor,
  ComplexClass: CompatComplex,
  denseFrom: mathFunctions.matrix as (nested: unknown) => unknown,
  sparseFrom: mathFunctions.sparse as (nested: unknown) => unknown,
  isOwnMatrix: isOwnBridgeMatrix,
});
const kernelArgumentConverter = createKernelArgumentConverter(convertForeignScalar);
// #1788: a SparseMatrix asks the mathjs `isZero` whether it can store a cell.
bindSparseCellZeroTest((value) => sharedKernelFunction('isZero')(value));
const withBigNumberPrecision = (precision: number, build: () => unknown): unknown =>
  mathFunctions.runWithConfig({ precision }, build);
const compatArgDefault = createCompatArg(
  mathFunctions.arg as (...args: unknown[]) => unknown,
  CompatBigNumberCtor,
  () => defaultConfig.precision ?? 64,
  withBigNumberPrecision,
  () => Math.PI
);
/** Per-instance forwarder (unique identity, no config wrapper overhead). */
function bindShim<T extends (...args: unknown[]) => unknown>(
  fn: T,
  BigNumberCtor: typeof CompatBigNumberCtor = CompatBigNumberCtor,
  options?: { promoteTrailingBoolean?: boolean }
): T {
  const bound = function (this: unknown, a: unknown, b: unknown) {
    if (arguments.length === 2 && typeof a === 'number' && typeof b === 'number') {
      const raw = fn(a, b);
      return typeof raw === 'number' ? raw : compatDecimalResult(raw, BigNumberCtor);
    }
    if (arguments.length === 1 && typeof a === 'number') {
      const raw = fn(a);
      return typeof raw === 'number' || typeof raw === 'boolean'
        ? raw
        : compatDecimalResult(raw, BigNumberCtor);
    }
    const args: unknown[] = new Array(arguments.length);
    for (let i = 0; i < arguments.length; i++) args[i] = arguments[i];
    return compatDecimalResult(
      fn(...promoteBooleanScalarsForBigNumber(args, BigNumberCtor, options)),
      BigNumberCtor
    );
  } as unknown as T;
  copyFunctionSurface(fn, bound);
  return bound;
}

/** Already applies `runWithConfig` / parity logic — skip the generic wrapper (#1780). */
const SELF_SCOPED_FUNCTION_KEYS = new Set<string>([
  'bignumber',
  // #1788: the kernel functions run in the instance scope themselves.
  ...MATHJS_KERNEL_FUNCTION_NAMES,
]);

/**
 * Front for a unary scalar shim (#889): a lone number in the real domain takes the Math
 * fast path (the table in shims.ts) and skips the config wrapper. Config only reaches the
 * other argument types (BigNumber precision, Complex, Unit, matrices).
 */
function withNumberFront(
  raw: (...args: unknown[]) => unknown,
  fp: UnaryNumberFastPath,
  configured: (...args: unknown[]) => unknown
): (...args: unknown[]) => unknown {
  const front = function (this: unknown, x?: unknown) {
    if (arguments.length === 1 && typeof x === 'number' && fp.inReal(x)) {
      return fp.fastNumber(x);
    }
    return configured.apply(this, arguments as unknown as unknown[]);
  };
  copyFunctionSurface(raw, front);
  return front;
}

/**
 * Copies the name, length, prototype and own properties of `from` onto the wrapper `to`.
 * Keys that refuse redefinition stay as they are.
 */
function copyFunctionSurface(
  from: (...args: unknown[]) => unknown,
  to: (...args: unknown[]) => unknown
): void {
  Object.defineProperty(to, 'name', { value: from.name, configurable: true });
  Object.defineProperty(to, 'length', { value: from.length, configurable: true });
  try {
    Object.setPrototypeOf(to, Object.getPrototypeOf(from));
  } catch {
    // exotic functions may refuse a prototype swap
  }
  const proto = Object.getOwnPropertyDescriptor(from, 'prototype');
  if (proto) {
    try {
      Object.defineProperty(to, 'prototype', proto);
    } catch {
      try {
        (to as { prototype: unknown }).prototype = (from as { prototype: unknown }).prototype;
      } catch {
        // class `.prototype` can be non-writable; instanceof still works if
        // Reflect.construct uses `from` as newTarget when the wrapper is used.
      }
    }
  }
  for (const key of Reflect.ownKeys(from)) {
    if (key === 'length' || key === 'name' || key === 'prototype') continue;
    if (Object.prototype.hasOwnProperty.call(to, key)) continue;
    const desc = Object.getOwnPropertyDescriptor(from, key);
    if (!desc) continue;
    try {
      Object.defineProperty(to, key, desc);
    } catch {
      // skip non-configurable exotic keys (caller/arguments)
    }
  }
}

function coerceBigNumberResultForNumberMode(
  config: MathJSConfig,
  args: readonly unknown[],
  result: unknown
): unknown {
  if (config.number === 'BigNumber') return result;
  if (args.length === 1 && typeof args[0] === 'bigint' && isBigNumber(result)) {
    return (result as InstanceType<typeof CompatBigNumberCtor>).toNumber();
  }
  return result;
}

function withCompatInstanceSurface<T extends (...args: unknown[]) => unknown>(
  fn: T,
  currentConfig: MathJSConfig,
  usesOverlay: () => boolean
): T {
  const inner = ((...args: unknown[]) =>
    fn(...promoteBooleanScalarsForBigNumber(args, CompatBigNumberCtor))) as T;
  copyFunctionSurface(fn, inner);
  return wrapWithInstanceConfig(inner, currentConfig, usesOverlay);
}

/** A function of the functions namespace, for the nested function that a typed error names. */
function nativeFunctionByName(name: string): unknown {
  return Reflect.get(mathFunctions, name);
}

const mathjsSurfaceNames = new Set<string>(MATHJS_PARITY_NAMES);

function wrapWithInstanceConfig<T extends (...args: unknown[]) => unknown>(
  fn: T,
  currentConfig: MathJSConfig,
  usesOverlay: () => boolean,
  BigNumberCtor: CompatDecimalBigNumberCtor = CompatBigNumberCtor,
  boundary: TypedErrorBoundaryOptions = {}
): T {
  const projectErrors = boundary.name !== undefined && mathjsSurfaceNames.has(boundary.name);
  const wrapped = function (this: unknown, a: unknown, b: unknown) {
    const construct = new.target;
    // The typed-error boundary of the wrapped native functions (#1787) covers the number
    // fast paths too (`column(NaN)` reports `number | identifier`, as in mathjs).
    try {
      if (!construct && !usesOverlay()) {
        if (arguments.length === 2 && typeof a === 'number' && typeof b === 'number') {
          const raw = fn.call(this, a, b);
          if (typeof raw === 'number' || typeof raw === 'boolean') return raw;
          return compatDecimalResult(
            coerceBigNumberResultForNumberMode(currentConfig, [a, b], raw),
            BigNumberCtor
          );
        }
        if (arguments.length === 1 && typeof a === 'number') {
          const raw = fn.call(this, a);
          if (typeof raw === 'number' || typeof raw === 'boolean') return raw;
          return compatDecimalResult(
            coerceBigNumberResultForNumberMode(currentConfig, [a], raw),
            BigNumberCtor
          );
        }
      }
    } catch (error) {
      throw toMathjsTypedError(
        projectErrors ? toMathjsError(error) : error,
        fn,
        arguments,
        nativeFunctionByName,
        boundary
      );
    }
    const args: unknown[] = new Array(arguments.length);
    for (let i = 0; i < arguments.length; i++) args[i] = arguments[i];
    const callArgs = promoteBooleanScalarsForBigNumber(
      args,
      BigNumberCtor as typeof CompatBigNumberCtor
    );
    const invoke = (): unknown => {
      if (construct) {
        return Reflect.construct(fn, callArgs, construct === wrapped ? fn : construct);
      }
      return fn.apply(this, callArgs);
    };
    const finish = (raw: unknown): unknown =>
      compatDecimalResult(
        coerceBigNumberResultForNumberMode(currentConfig, callArgs, raw),
        BigNumberCtor
      );
    try {
      if (!usesOverlay()) {
        return finish(invoke());
      }
      return finish(mathFunctions.runWithConfig(currentConfig, invoke));
    } catch (error) {
      throw toMathjsTypedError(
        projectErrors ? toMathjsError(error) : error,
        fn,
        args,
        nativeFunctionByName,
        boundary
      );
    }
  };
  copyFunctionSurface(fn, wrapped);
  return wrapped as T;
}

/** True for `all`, or for the `all` of another installed copy of this package. */
function isCompleteFactoryBundle(factories: unknown): boolean {
  return (
    factories === all ||
    (typeof factories === 'object' &&
      factories !== null &&
      Object.getOwnPropertyDescriptor(factories, fullFactoryBundle)?.value === true)
  );
}

/**
 * Create a MathTS instance with mathjs-compatible API
 *
 * As in mathjs 15.3.0, the instance holds the functions of the given factories and
 * nothing else: `create(all)` is the complete instance, `create({ addDependencies })`
 * an instance with `add` and what it needs, and `create()` (or any input without a
 * factory, such as `{}`) a bare instance with `config`, `import`, `create` and the type
 * tests. An input that holds a value other than a factory, such as another instance or
 * `{ ...all, foo: 1 }`, throws `TypeError: Factory, Object, or Array expected`.
 *
 * @param factories - The factory functions to load (`all` for every function).
 * @param config - Configuration options
 * @returns MathTS instance with mathjs-compatible API
 *
 * @example
 * ```typescript
 * import { create, all } from '@danielsimonjr/mathts-compat';
 * const math = create(all);
 *
 * math.add(1, 2);             // 3
 * math.complex(3, 4);         // Complex(3, 4)
 * math.matrix([[1,2],[3,4]]); // dense Matrix
 * math.det([[1,2],[3,4]]);    // -2  (full functions surface)
 * ```
 */
export function create(
  factories?: CompatFactoryInput,
  config: Partial<MathJSConfig> = {}
): MathInstance {
  bindCompatMatrixPromotion({
    DenseMatrix: compatMatrixConstructors.DenseMatrix,
    SparseMatrix: compatMatrixConstructors.SparseMatrix,
    ImmutableDenseMatrix: compatMatrixConstructors.ImmutableDenseMatrix,
  });

  if (!isCompleteFactoryBundle(factories)) {
    // #1853: mathjs imports `Object.values(deepFlatten(factories))` into a bare
    // instance; the factory loader of the functions package does the same, with the
    // same errors (a missing dependency throws the plain mathjs Error).
    assertNoNullImport(factories);
    const selected = runWithMathjsErrors(() =>
      mathFunctions.factory_compatBridge.createFactoryInstance(factories, config)
    );
    applySelectedBundleErrorBoundaries(selected as Record<string, unknown>);
    return selected as MathInstance;
  }

  const defaultsAtCreate = readCompatibilityDefaults();
  const configBaseline: MathJSConfig = {
    ...defaultsAtCreate,
    ...config,
  };
  const createdWithCustomConfig = instanceConfigUsesOverlay(configBaseline, defaultsAtCreate);
  const currentConfig: MathJSConfig = { ...configBaseline };
  const readSparseTolerances = () => currentConfig;

  const booleanTyped = mathFunctions.factory_compatBridge.createCompatTyped();
  for (const to of ['number', 'BigNumber']) {
    booleanTyped.addConversion(
      {
        from: 'Fraction',
        to,
        convert: () => {
          throw new TypeError(FRACTION_TO_BIGNUMBER_ERROR);
        },
      },
      { override: true }
    );
  }

  const compatErf = createCompatErfExpression(mathFunctions.erf as (...args: unknown[]) => unknown);
  const compatGamma = createCompatGammaBigNumberGuard(
    mathFunctions.gamma as (...args: unknown[]) => unknown,
    convertForeignScalar
  );
  installG09BridgeMatrixSubsetPatch(mathFunctions.matrix([]));
  const compatSubset = createCompatSubsetG09(
    mathFunctions.subset as (...args: never[]) => unknown,
    {
      add: mathFunctions.add as (...args: unknown[]) => unknown,
      zeros: mathFunctions.zeros as (dims: number | number[]) => unknown,
      matrix: shims.matrix as (...args: unknown[]) => unknown,
      sparse: shims.sparse as (...args: unknown[]) => unknown,
    },
    () => currentConfig.legacySubset === true
  );

  // G06 (#1554): bernoulli keeps BigNumber / Fraction inputs; compare rejects a Complex
  // operand the mathjs way. All compat-only adapters.
  const compatBernoulli = createCompatBernoulli(
    mathFunctions.bernoulli as (...args: unknown[]) => unknown,
    {
      convert: convertForeignScalar,
      BigNumberClass: CompatBigNumberCtor,
      FractionClass: mathjsFractionClass as unknown as new (
        n: bigint,
        d: bigint
      ) => import('@danielsimonjr/mathts-core').Fraction,
      precision: () => currentConfig.precision ?? 64,
    }
  );
  const compatGeometry = createCompatGeometry({
    config: currentConfig,
    scope: (name) => instance[name],
  });

  // The overlay decision diffs every config key. Each wrapped call used to repeat that
  // diff (a Set per call, #889); it now recomputes only after config() changes the config.
  let configGeneration = 0;
  let decidedGeneration = -1;
  let overlayNeeded = createdWithCustomConfig;
  // Always give `create(all)` its own Unit class. Patching `typeConverters` on
  // `instanceSymbols.Unit` would mutate the shared native constructor that
  // functions/core use (#1551).
  const localUnits = wrapCompatUnitSources(
    mathFunctions.factory_compatBridge.createCompatUnitSources(currentConfig),
    () => currentConfig.number
  );
  // Filled when the instance BigNumber class is built (below). mathjs applies
  // a precision config change onto that class and leaves a direct
  // `BigNumber.precision = n` assignment in place until then.
  let applyInstanceBigNumberPrecision: () => void = () => {};
  const instanceConfig = mathFunctions.factory_compatBridge.configFactory(
    currentConfig as RuntimeConfig,
    (event, current, previous, changes) => {
      configGeneration += 1;
      localUnits.update(current, previous);
      if (current.precision !== previous.precision) {
        applyInstanceBigNumberPrecision();
      }
      if (current.number !== previous.number || current.precision !== previous.precision) {
        for (const [key, read] of Object.entries(constantReaders)) {
          if (!Object.isFrozen(instance)) instance[key] = read();
        }
      }
      const emit = instance.emit as ((...args: unknown[]) => void) | undefined;
      emit?.(event, current, previous, changes);
    }
  );
  const usesOverlay = (): boolean => {
    if (decidedGeneration !== configGeneration) {
      decidedGeneration = configGeneration;
      overlayNeeded =
        createdWithCustomConfig || instanceConfigUsesOverlay(currentConfig, configBaseline);
    }
    return overlayNeeded;
  };

  const instanceBigNumberClass = createInstanceBigNumberClass(
    () => currentConfig,
    usesOverlay,
    (apply) => {
      applyInstanceBigNumberPrecision = apply;
    }
  );
  const compatBignumberBackend = (...args: unknown[]): unknown =>
    (
      mathFunctions.factory_compatBridge.compatFactoryExports().createBignumber({
        typed: mathFunctions.factory_compatBridge.createCompatTyped(),
        BigNumber: instanceBigNumberClass,
      }) as (...values: unknown[]) => unknown
    )(...args);
  const scopedBignumber = createCompatBignumberShim(instanceBigNumberClass, (...args) => {
    const run = () => compatDecimalResult(compatBignumberBackend(...args), instanceBigNumberClass);
    return usesOverlay() ? mathFunctions.runWithConfig(currentConfig, run) : run();
  });
  const readInstancePi = (): unknown => {
    const build = (): unknown => {
      const pi = configuredMathjsConstant('pi', Math.PI, {
        ...currentConfig,
        number: 'BigNumber',
      });
      return new instanceBigNumberClass(
        (pi as InstanceType<typeof CompatBigNumberCtor>).toString()
      );
    };
    return usesOverlay() ? mathFunctions.runWithConfig(currentConfig, build) : build();
  };
  const compatArg = createCompatArg(
    mathFunctions.arg as (...args: unknown[]) => unknown,
    instanceBigNumberClass,
    () => currentConfig.precision ?? 64,
    withBigNumberPrecision,
    readInstancePi
  );

  // mathjs binds `create` of an instance to its factories (`create.bind(null,
  // factories)`): the first argument is the config, and a second one is ignored.
  function createSibling(input?: CompatInstanceCreateInput): MathInstance {
    return create(factories, input as Partial<MathJSConfig> | undefined);
  }

  const originalSurface: Record<string, unknown> = { ...mathFunctions, ...instanceSymbols };
  // #1788: the relational and the statistics functions come from the mathjs kernel of
  // this instance (mathjs-kernel.ts), built on first use.
  let kernelResolver: KernelResolver | undefined;
  const kernelBinding: KernelBinding = {
    kernel: () =>
      (kernelResolver ??= createMathjsKernel(
        {
          config: currentConfig,
          BigNumber: instanceBigNumberClass,
          Complex: instanceSymbols.Complex,
          Fraction: mathjsFractionClass,
          DenseMatrix: compatMatrixConstructors.DenseMatrix,
          SparseMatrix: compatMatrixConstructors.SparseMatrix,
          Unit: localUnits.Unit,
        },
        mathjsStatisticsOverrides({
          IndexError: instanceSymbols.IndexError,
          config: currentConfig,
          nativeVariance: mathFunctions.variance as (data: number[], n: string) => unknown,
          nativeStd: mathFunctions.std as (data: number[], n: string) => unknown,
        })
      )),
    convert: kernelArgumentConverter,
    result: (value) => compatDecimalResult(value, instanceBigNumberClass),
    scope: (run) => {
      try {
        return usesOverlay()
          ? mathFunctions.runWithConfig(currentConfig as RuntimeConfig, run)
          : run();
      } catch (error) {
        throw toMathjsKernelError(toMathjsError(error));
      }
    },
  };
  const kernelFunctions = Object.fromEntries(
    MATHJS_KERNEL_FUNCTION_NAMES.map((name) => [
      name,
      bindKernelFunction(name, kernelBinding, originalSurface[name]),
    ])
  );

  const compatResize = allFactories.createResize({ config: currentConfig, matrix: shims.matrix });
  const compatDiag = allFactories.createDiag({
    typed: mathFunctions.factory_compatBridge.createCompatTyped(),
    matrix: mathFunctions.matrix,
    DenseMatrix: mathFunctions.factory_compatBridge.constructors.DenseMatrix,
    SparseMatrix: mathFunctions.factory_compatBridge.constructors.SparseMatrix,
  });
  const flat: Record<string, unknown> = {
    // Full @danielsimonjr/mathts-functions namespace — det, integrate, eigs,
    // simplify, and the rest. The compat-specific shims below overlay it.
    ...originalSurface,
    create: createSibling,

    // #1788: relational and statistics functions of the mathjs kernel.
    ...kernelFunctions,

    // Per-instance config — does not mutate the functions singleton; wrapped
    // methods run under runWithConfig(currentConfig, …).
    config: instanceConfig,

    // Type creation
    complex: shims.complex,
    fraction: shims.fraction,
    bignumber: scopedBignumber,
    matrix: withSparseFactoryTolerance(shims.matrix, readSparseTolerances, true),
    sparse: withSparseFactoryTolerance(shims.sparse, readSparseTolerances),
    // mathjs rejects a BigNumber symbolic order before the numeric kernel.
    // A real SparseMatrix (sparse() clones) reaches that check; a BigNumber
    // order must stay a typed-function TypeError, matching mathjs 15.3.0.
    slu: (...args: unknown[]) => {
      if (isBigNumber(args[1])) {
        throw new TypeError(
          'Unexpected type of argument in function slu (expected: number or bigint or string or boolean, actual: BigNumber, index: 1)'
        );
      }
      return (mathFunctions.slu as (...callArgs: unknown[]) => unknown)(...args);
    },

    // Arithmetic and bitwise: the 45 functions of MATHJS_DISPATCH_NAMES come from the
    // mathjs factories (#1787), built below.
    zpk2tf: bindShim(compatZpk2tf, instanceBigNumberClass),
    freqz: bindShim(compatFreqz, instanceBigNumberClass),
    isPositive: bindShim(shims.isPositive, instanceBigNumberClass),
    isNegative: bindShim(shims.isNegative, instanceBigNumberClass),
    isInteger: bindShim(shims.isInteger, instanceBigNumberClass),
    isPrime: bindShim(shims.isPrime, instanceBigNumberClass),
    isZero: bindShim(shims.isZero, instanceBigNumberClass),

    // Trigonometry — #1587: a Fraction argument throws the mathjs conversion error.
    sin: withFractionRejection(shims.sin, 1),
    cos: withFractionRejection(shims.cos, 1),
    tan: withFractionRejection(shims.tan, 1),
    asin: withFractionRejection(shims.asin, 1),
    acos: withFractionRejection(shims.acos, 1),
    atan: withFractionRejection(shims.atan, 1),
    atan2: (() => {
      const atan2BigNumberAndTyped = (...args: unknown[]) => {
        if (args.length === 2) {
          const [a, b] = args;
          const aBn = isBigNumber(a);
          const bBn = isBigNumber(b);
          if (
            (aBn || bBn) &&
            (aBn || typeof a === 'number' || typeof a === 'boolean') &&
            (bBn || typeof b === 'number' || typeof b === 'boolean')
          ) {
            const outPrec = currentConfig.precision ?? 64;
            const prev = NativeBigNumber.config();
            try {
              NativeBigNumber.config({ precision: outPrec + 8 });
              const yVal = new NativeBigNumber(
                aBn ? (a as { toString(): string }).toString() : Number(a)
              );
              const xVal = new NativeBigNumber(
                bBn ? (b as { toString(): string }).toString() : Number(b)
              );
              const raw = NativeBigNumber.atan2(yVal, xVal);
              NativeBigNumber.config({ precision: outPrec });
              const rounded = raw.toSignificantDigits(outPrec);
              return new instanceBigNumberClass(rounded.toString());
            } finally {
              NativeBigNumber.config(prev);
            }
          }
        }
        return (shims.atan2 as (...a: unknown[]) => unknown)(...args);
      };
      return withFractionRejection(
        createCompatAtan2(atan2BigNumberAndTyped, {
          DenseMatrix: compatMatrixConstructors.DenseMatrix,
          SparseMatrix: compatMatrixConstructors.SparseMatrix,
        })
      );
    })(),

    // Complex-specific
    conj: shims.conj,
    re: shims.re,
    im: shims.im,
    // #1550: the native `arg` keeps a BigNumber operand a BigNumber.
    arg: compatArg,

    // Matrix-specific
    transpose: shims.transpose,
    det: shims.det,
    identity: withFractionRejection(
      withConvertedScalars(convertForeignScalar, withIdentityValidation(shims.identity))
    ),
    zeros: withFractionRejection(withConvertedScalars(convertForeignScalar, mathFunctions.zeros)),
    ones: withFractionRejection(withConvertedScalars(convertForeignScalar, shims.ones)),
    size: mathFunctions.size,

    // Type checking
    isComplex: shims.isComplex,
    isFraction: shims.isFraction,
    isBigNumber: shims.isBigNumber,
    isNumber: shims.isNumber,
    isMatrix: shims.isMatrix,

    // Constants
    i: shims.i,
    pi: shims.pi,
    e: shims.e,
    phi: shims.phi,
    tau: shims.tau,
    LN2: shims.LN2,
    LN10: shims.LN10,
    LOG2E: shims.LOG2E,
    LOG10E: shims.LOG10E,
    SQRT2: shims.SQRT2,
    SQRT1_2: shims.SQRT1_2,
    Infinity: shims.Infinity,
    NaN: shims.NaN,

    // #1553 / #1584 — mathjs 15.3.0 solveODE; the scipy-style solveODE stays in functions.
    // eigs, schur, sylvester and lyap come from the mathjs linear-algebra scope (#1791).
    solveODE: bindShim(compatMathjsSolveODE),
    // #1792 — mathjs 15.3.0 geometry (the native functions differ by design).
    distance: compatGeometry.distance,
    intersect: compatGeometry.intersect,

    // Placeholder; rebound below once `instance` exists so chain methods can
    // resolve against the full surfaced namespace.
    chain: (() => {
      throw new Error('chain not initialized');
    }) as MathInstance['chain'],
  };

  // Layout (#1200): the mathjs-parity names are own keys of the instance; every other
  // name is on a prototype level below it (see instance-layout.ts). Both stay in V8
  // fast mode, so `math.x` is not a dictionary lookup.
  const parityNames = mathjsSurfaceNames;
  // Internal names of the functions namespace (#1216) are not surfaced: not own, not
  // inherited. A value that the caller supplies under such a name stays (#1250).
  const functionsNamespace = mathFunctions as unknown as Record<string, unknown>;
  const g08Overrides = applyG08CompatOverrides(
    {
      factory_asinh: mathFunctions.factory_asinh,
      factory_acosh: namedCompatAcosh,
      factory_atanh: mathFunctions.factory_atanh,
      acoth: mathFunctions.acoth,
      acsch: mathFunctions.acsch,
      asech: namedCompatAsech,
      factory_acsc: mathFunctions.factory_acsc,
      factory_asec: mathFunctions.factory_asec,
    },
    { predictable: () => Boolean(currentConfig.predictable) }
  );
  type TrigBase = (...args: unknown[]) => unknown;
  const compatTrigOverrides = createCompatTrigOverrides({
    getConfig: () => currentConfig,
    getBigNumberCtor: () => instanceBigNumberClass,
    bases: {
      sin: mathFunctions.factory_sin,
      cos: mathFunctions.factory_cos,
      tan: mathFunctions.factory_tan,
      cot: mathFunctions.factory_cot,
      sec: mathFunctions.factory_sec,
      csc: mathFunctions.factory_csc,
      asin: shims.asin as TrigBase,
      acos: shims.acos as TrigBase,
      atan: shims.atan as TrigBase,
      acot: mathFunctions.factory_acot,
      asec: g08Overrides.asec,
      acsc: g08Overrides.acsc,
      sinh: mathFunctions.factory_sinh,
      cosh: mathFunctions.factory_cosh,
      tanh: mathFunctions.factory_tanh,
      coth: mathFunctions.coth as TrigBase,
      sech: mathFunctions.sech as TrigBase,
      csch: mathFunctions.csch as TrigBase,
      asinh: g08Overrides.asinh,
      acosh: g08Overrides.acosh,
      atanh: g08Overrides.atanh,
      acoth: g08Overrides.acoth,
      asech: g08Overrides.asech,
      acsch: g08Overrides.acsch,
    },
  });
  const g07Logical = createG07LogicalParity();
  const {
    rangeEvaluate: g18RangeEvaluate,
    range: g18RangeNative,
    ...g18Surface
  } = g18InstanceOverrides(() => currentConfig);
  const g18RangeLoopDeps = {
    add: mathFunctions.add as (a: unknown, b: unknown) => unknown,
    smaller: mathFunctions.smaller as (a: unknown, b: unknown) => boolean,
    smallerEq: mathFunctions.smallerEq as (a: unknown, b: unknown) => boolean,
    larger: mathFunctions.larger as (a: unknown, b: unknown) => boolean,
    largerEq: mathFunctions.largerEq as (a: unknown, b: unknown) => boolean,
    isPositive: mathFunctions.isPositive as (x: unknown) => boolean,
    isZero: mathFunctions.isZero as (x: unknown) => boolean,
    matrixOut: (values: unknown[]) => shims.matrix(values),
  };
  const g18RangeCore = (...args: unknown[]) =>
    createCompatRangeDispatch(
      guardCompatRangeZeroStep(g18RangeNative),
      instanceBigNumberClass,
      (value) => shims.fraction(value),
      g18RangeLoopDeps
    )(...args);
  const g18Range = (...args: unknown[]) => {
    const core = g18RangeCore(...args);
    const includeEnd = args.length > 0 && args[args.length - 1] === true;
    const rangeEnds = includeEnd ? args.slice(0, -1) : args;
    const bigNumberEndpoints =
      rangeEnds.length === 2 &&
      rangeEnds.every(
        (value) =>
          typeof value === 'object' &&
          value !== null &&
          ((value as { isBigNumber?: boolean }).isBigNumber === true ||
            (value as { type?: string }).type === 'BigNumber')
      );
    if (includeEnd && bigNumberEndpoints) {
      const boxed = core as { toArray?: () => unknown[] };
      const arr = typeof boxed.toArray === 'function' ? boxed.toArray() : [];
      const endText = (rangeEnds[1] as { toString(): string }).toString();
      const lastText = arr.length > 0 ? String(arr[arr.length - 1]) : '';
      if (lastText !== endText) {
        return shims.matrix([
          ...arr.map((entry) => new instanceBigNumberClass(String(entry))),
          new instanceBigNumberClass(endText),
        ]);
      }
    }
    return normalizeCompatRangeResult(args, core, instanceBigNumberClass, (values) =>
      shims.matrix(values)
    );
  };
  copyFunctionSurface(g18RangeNative as (...args: unknown[]) => unknown, g18Range);
  // #1790, #1846: the symbolic algebra of this instance. Its dependencies are members of the
  // finished instance, read at call time.
  const symbolicAlgebraHolder: { instance?: Record<string, unknown> } = {};
  const symbolicAlgebra = createSymbolicAlgebra({
    config: currentConfig,
    member: (name) => (symbolicAlgebraHolder.instance ?? flat)[name],
    finishNode: (node) => {
      const owner = symbolicAlgebraHolder.instance;
      return wrapParseNodeForCompatToString(
        (owner ? rebuildWithNodeClasses(node, owner) : node) as {
          toString(options?: unknown): string;
        },
        currentConfig.number
      );
    },
  });
  const compatDefaultOverrides = {
    flatten: compatFlatten,
    partitionSelect: compatPartitionSelect,
    // #1789: the 24 unary trig functions, with the mathjs BigNumber and Complex
    // conventions and the #1587 Fraction rejection.
    ...compatTrigOverrides,
    bernoulli: compatBernoulli,
    erf: compatErf,
    gamma: withMatrixMapHintOnUnary('gamma', withFractionRejection(compatGamma, 1)),
    nthRoots: namedCompatNthRoots,
    // #1587: count of a boolean is the string length; size/inv take one argument.
    count: withCountBoolean(mathFunctions.count),
    size: shims.size,
    inv: withFixedArity('inv', 1, mathFunctions.inv),
    // #1583 / #1588: the mathjs-shaped mad and the Matrix-returning expm.
    format: (() => {
      const formatImpl = namedFormat as (...args: unknown[]) => string;
      const formatFn = (...args: unknown[]): string => {
        if (args.length === 0 || args.length > 2) {
          return formatImpl(...args);
        }
        const [value, options] = args;
        const merged = normalizeInstanceFormatOptions(value, options, currentConfig.precision);
        const call = (): string =>
          merged === undefined ? formatImpl(value) : formatImpl(value, merged);
        return usesOverlay()
          ? (mathFunctions.runWithConfig(currentConfig, call) as string)
          : call();
      };
      // The typed signatures of mathjs 15.3.0 (`format(value)` and
      // `format(value, Object | function | number | BigNumber)`): a callback user such as
      // `map` reads the arity from them, and other options throw the typed TypeError.
      return mathFunctions.factory_compatBridge.createCompatTyped()('format', {
        any: (value: unknown) => formatFn(value),
        'any, Object | function | number | BigNumber': (value: unknown, options: unknown) =>
          formatFn(value, options),
      });
    })() as typeof namedFormat,
    bin: namedBin,
    oct: namedOct,
    hex: namedHex,
    print: namedPrint,
    string: namedCompatString,
    setUnion: namedSetUnion,
    setCartesian: namedSetCartesian,
    setDifference: namedSetDifference,
    setDistinct: namedSetDistinct,
    setIntersect: namedSetIntersect,
    setIsSubset: namedSetIsSubset,
    setMultiplicity: namedSetMultiplicity,
    setPowerset: namedSetPowerset,
    setSize: namedSetSize,
    setSymDifference: namedSetSymDifference,
    toBest: namedToBest,
    to: compatTo,
    unit: localUnits.unit,
    createUnit: localUnits.createUnit,
    combinations: namedCombinations,
    combinationsWithRep: namedCombinationsWithRep,
    permutations: namedPermutations,
    lgamma: namedLgamma,
    typeOf: withFixedArity('typeOf', 1, mathFunctions.typeOf),
    number: (() => {
      const number = Object.assign(
        mathFunctions.factory_compatBridge.createCompatTyped()('number', {
          '': () => 0,
          'number | BigNumber | bigint | Fraction | Unit | string | Array | Matrix | null | boolean':
            (value: unknown) =>
              typeof value === 'string'
                ? parseMathjsNumberLiteral(value)
                : mathFunctions.number(value),
          'Unit, Unit | string | boolean': (
            value: { toNumeric(unit: unknown): unknown },
            unit: unknown
          ) => Number(value.toNumeric(typeof unit === 'boolean' ? String(unit) : unit)),
        }),
        { fromJSON: (mathFunctions.number as { fromJSON?: unknown }).fromJSON }
      );
      return keepSurface(number, (...args: unknown[]) => {
        const [value] = args;
        if (args.length === 1 && (isBigNumberLike(value) || isMathjsFraction(value))) {
          return mathFunctions.number(value);
        }
        return number(...args);
      });
    })(),
    numeric: createCompatNumeric(mathFunctions.numeric as (...args: unknown[]) => unknown),
    boolean: mathFunctions.factory_compatBridge.compatFactoryExports().createBoolean({
      typed: booleanTyped,
    }),
    bigint: mathFunctions.factory_compatBridge.compatFactoryExports().createBigint({
      typed: mathFunctions.factory_compatBridge.createCompatTyped(),
    }),
    ...g18Surface,
    range: g18Range,
    nullish: g07Logical.nullish,
    not: g07Logical.not,
    and: g07Logical.and,
    or: g07Logical.or,
    xor: g07Logical.xor,
    rotate: (...args: unknown[]) => {
      const fn = mathFunctions.rotate as (...a: unknown[]) => unknown;
      if (
        !args.some((a) => isBigNumber(a) || (Array.isArray(a) && a.some((e) => isBigNumber(e))))
      ) {
        return fn(...args);
      }
      const outPrec = currentConfig.precision ?? 64;
      const prev = NativeBigNumber.config();
      try {
        NativeBigNumber.config({ precision: outPrec + 8 });
        const toNative = (v: unknown): unknown =>
          isBigNumber(v)
            ? new NativeBigNumber((v as { toString(): string }).toString())
            : Array.isArray(v)
              ? v.map(toNative)
              : v;
        const raw = mathFunctions.runWithConfig({ ...currentConfig, precision: outPrec + 8 }, () =>
          fn(...args.map(toNative))
        );
        NativeBigNumber.config({ precision: outPrec });
        const roundBn = (v: unknown): unknown => {
          if (isBigNumber(v)) {
            return new instanceBigNumberClass(
              (v as { toSignificantDigits(p: number): { toString(): string } })
                .toSignificantDigits(outPrec)
                .toString()
            );
          }
          if (Array.isArray(v)) return v.map(roundBn);
          if (
            typeof v === 'object' &&
            v !== null &&
            (v as { isMatrix?: boolean; map?: (cb: (x: unknown) => unknown) => unknown })
              .isMatrix === true
          ) {
            return (v as { map: (cb: (x: unknown) => unknown) => unknown }).map(roundBn);
          }
          return v;
        };
        return roundBn(raw);
      } finally {
        NativeBigNumber.config(prev);
      }
    },
    rotationMatrix: (...args: unknown[]) => {
      const fn = mathFunctions.rotationMatrix as (...a: unknown[]) => unknown;
      const promote = (value: unknown): unknown =>
        promoteToCompatMatrix(value, {
          DenseMatrix: compatMatrixConstructors.DenseMatrix,
          SparseMatrix: compatMatrixConstructors.SparseMatrix,
          ImmutableDenseMatrix: compatMatrixConstructors.ImmutableDenseMatrix,
        });
      const matrixFactory = shims.matrix as (...args: unknown[]) => unknown;
      if (!args.some((a) => isBigNumber(a))) {
        return normalizeCompatRotationMatrix(fn(...args), matrixFactory, (v) =>
          promote(inheritMatrixDatatype(v, args))
        );
      }
      const outPrec = currentConfig.precision ?? 64;
      const prev = NativeBigNumber.config();
      try {
        NativeBigNumber.config({ precision: outPrec + 8 });
        const toNative = (v: unknown): unknown =>
          isBigNumber(v)
            ? new NativeBigNumber((v as { toString(): string }).toString())
            : Array.isArray(v)
              ? v.map(toNative)
              : v;
        const raw = mathFunctions.runWithConfig({ ...currentConfig, precision: outPrec + 8 }, () =>
          fn(...args.map(toNative))
        );
        NativeBigNumber.config({ precision: outPrec });
        const roundBn = (v: unknown): unknown => {
          if (isBigNumber(v)) {
            return new instanceBigNumberClass(
              (v as { toSignificantDigits(p: number): { toString(): string } })
                .toSignificantDigits(outPrec)
                .toString()
            );
          }
          if (
            typeof v === 'object' &&
            v !== null &&
            (v as { isMatrix?: boolean; map?: (cb: (x: unknown) => unknown) => unknown })
              .isMatrix === true
          ) {
            return (v as { map: (cb: (x: unknown) => unknown) => unknown }).map(roundBn);
          }
          return v;
        };
        return normalizeCompatRotationMatrix(roundBn(raw), matrixFactory, (v) =>
          promote(inheritMatrixDatatype(v, args))
        );
      } finally {
        NativeBigNumber.config(prev);
      }
    },
    map: createCompatMap(mathFunctions.map as (...args: unknown[]) => unknown),
    matrixFromRows: namedCompatMatrixFromRows,
    matrixFromColumns: namedCompatMatrixFromColumns,
    matrixFromFunction: createCompatMatrixFromFunction(
      mathFunctions.matrixFromFunction as (...args: unknown[]) => unknown,
      compatMatrixConstructors
    ),
    reshape: createCompatReshape(
      mathFunctions.reshape as (...args: unknown[]) => unknown,
      instanceBigNumberClass
    ),
    ctranspose: (...args: unknown[]) => {
      const raw = (mathFunctions.ctranspose as (...a: unknown[]) => unknown)(...args);
      return promoteToCompatMatrix(inheritMatrixDatatype(raw, [args[0]]), {
        DenseMatrix: compatMatrixConstructors.DenseMatrix,
        SparseMatrix: compatMatrixConstructors.SparseMatrix,
        ImmutableDenseMatrix: compatMatrixConstructors.ImmutableDenseMatrix,
      });
    },
    subset: compatSubset,
    clone: withFixedArity('clone', 1, (...args: unknown[]) => {
      const result = (mathFunctions.clone as (...a: unknown[]) => unknown)(...args);
      return promoteToCompatMatrix(result, {
        DenseMatrix: compatMatrixConstructors.DenseMatrix,
        SparseMatrix: compatMatrixConstructors.SparseMatrix,
        ImmutableDenseMatrix: compatMatrixConstructors.ImmutableDenseMatrix,
      });
    }),
    concat: createConcatForShim({ matrix: shims.matrix, isInteger: mathFunctions.isInteger }),
    resize: (...args: unknown[]) => {
      if (args.length < 2 || args.length > 3) {
        throw new instanceSymbols.ArgumentsError('resize', args.length, 2, 3);
      }
      if (typeof args[0] === 'string') {
        return Reflect.apply(compatResize, undefined, args);
      }
      const result = (mathFunctions.resize as (...a: unknown[]) => unknown)(...args);
      const promoted = promoteToCompatMatrix(inheritMatrixDatatype(result, [args[0]]), {
        DenseMatrix: compatMatrixConstructors.DenseMatrix,
        SparseMatrix: compatMatrixConstructors.SparseMatrix,
        ImmutableDenseMatrix: compatMatrixConstructors.ImmutableDenseMatrix,
      });
      if (
        typeof promoted === 'object' &&
        promoted !== null &&
        (promoted as { isMatrix?: boolean; map?: (cb: (v: unknown) => unknown) => unknown })
          .isMatrix === true &&
        typeof (promoted as { map?: unknown }).map === 'function'
      ) {
        return (promoted as { map: (cb: (v: unknown) => unknown) => unknown }).map((v) =>
          isComplex(v) ? toCompatComplex(new CompatComplexBase(v.re, v.im)) : v
        );
      }
      return promoted;
    },
    simplify: symbolicAlgebra.simplify,
    simplifyConstant: symbolicAlgebra.simplifyConstant,
    simplifyCore: symbolicAlgebra.simplifyCore,
    resolve: symbolicAlgebra.resolve,
    derivative: symbolicAlgebra.derivative,
    rationalize: symbolicAlgebra.rationalize,
    symbolicEqual: symbolicAlgebra.symbolicEqual,
    leafCount: symbolicAlgebra.leafCount,
  };
  const overriddenNames = Object.keys(compatDefaultOverrides).filter(
    (name) => originalSurface[name] === functionsNamespace[name]
  ) as (keyof typeof compatDefaultOverrides)[];
  for (const name of overriddenNames) {
    const raw = compatDefaultOverrides[name];
    flat[name] =
      typeof raw === 'function'
        ? withCompatInstanceSurface(
            raw as (...args: unknown[]) => unknown,
            currentConfig,
            usesOverlay
          )
        : raw;
  }
  const bigNumberDecimalTrigKeys = [
    'asin',
    'sin',
    'cosh',
    'cot',
    'coth',
    'csc',
    'sec',
    'sech',
    'acosh',
    'acot',
    'acoth',
    'acsc',
    'asinh',
  ] as const;
  for (const key of bigNumberDecimalTrigKeys) {
    const raw = compatDefaultOverrides[key];
    if (typeof raw !== 'function') continue;
    const surfaced = withCompatInstanceSurface(
      raw as (...args: unknown[]) => unknown,
      currentConfig,
      usesOverlay
    );
    copyFunctionSurface(raw as (...args: unknown[]) => unknown, surfaced);
    flat[key] = surfaced;
  }
  flat.diag = withCompatInstanceSurface(
    createCompatDiag((...args) => {
      const value = args[0];
      const matrix = value as { size?: () => number[] };
      const size = shims.isMatrix(value) && typeof matrix.size === 'function' ? matrix.size() : [];
      const emptyVector =
        (Array.isArray(value) && value.length === 0) || (size.length === 1 && size[0] === 0);
      const diag = emptyVector ? compatDiag : mathFunctions.diag;
      return Reflect.apply(diag, undefined, args);
    }, instanceBigNumberClass),
    currentConfig,
    usesOverlay
  );
  flat.Unit = localUnits.Unit;
  // #1791 / #1843: the mathjs 15.3.0 linear algebra (see mathjs-linalg/scope.ts).
  // The BigNumbers of a part become the BigNumbers of the instance; `map` of a matrix gives
  // the class below the compat class, so the matrix is promoted again after it.
  const finishLinalgPart = (part: unknown): unknown => {
    const finished = compatDecimalResult(part, instanceBigNumberClass);
    return finished === part ? part : promoteMatrixResult(finished);
  };
  for (const name of LINALG_NAMES) {
    const fn = compatLinalg[name];
    const bound = function (this: unknown, ...args: unknown[]): unknown {
      for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        // A matrix of the compat classes stays as it is (the conversion would rebuild it from
        // its entries and drop its datatype), and the scope function converts a matrix of
        // `@danielsimonjr/mathts-matrix` to the compat matrix of the same data and storage
        // (#1853); a foreign value becomes a compat one.
        if (typeof arg !== 'object' || arg === null) continue;
        if (isCompatWrappedMatrix(arg) || isNativeMatrix(arg)) continue;
        args[i] = convertForeignScalar(arg);
      }
      // The scope function applies the config of the instance: inside it, a BigNumber of the
      // instance class keeps the guard digits of the computation (#1787).
      const run = (): unknown => {
        instanceConfigScope.enter();
        try {
          return fn.apply(this, args);
        } finally {
          instanceConfigScope.exit();
        }
      };
      const raw = usesOverlay() ? mathFunctions.runWithConfig(currentConfig, run) : run();
      return typeof raw === 'object' && raw !== null ? mapLinalgResult(raw, finishLinalgPart) : raw;
    };
    copyFunctionSurface(fn, bound);
    flat[name] = bound;
  }
  // #1799: the functions that can reach a native ParseError, NumericError or
  // DomainError throw the mathjs error instead.
  const errorBoundaryNames = applyMathjsErrorBoundaries(flat);
  const flatKeys = Object.keys(flat).filter(
    (key) => !(INTERNAL_NAMES.has(key) && Object.is(flat[key], functionsNamespace[key]))
  );
  const inheritedKeys = flatKeys.filter((key) => !parityNames.has(key));
  const { levels, perLevel } = createPrototypeLevels(inheritedKeys.length);
  const instance = Object.create(levels[0] ?? Object.prototype) as Record<string, unknown>;
  symbolicAlgebraHolder.instance = instance;
  // #1790: the named `simplifyConstant` of mathjs is created before its parser and rejects a string.
  registerNodesOnlySimplifyConstant(
    instance,
    withMathjsErrors(
      withCompatInstanceSurface(symbolicAlgebra.simplifyConstantOfNodes, currentConfig, usesOverlay)
    )
  );
  const constantReaders = compatConstantReaders(
    flat,
    currentConfig,
    localUnits.Unit as typeof instanceSymbols.Unit,
    (name) => originalSurface[name] === functionsNamespace[name],
    instanceBigNumberClass
  );
  const expressionConstants: Record<string, () => unknown> = {};
  for (const name of overriddenNames) {
    if (name === 'range') {
      expressionConstants.range = () => g18RangeEvaluate;
      continue;
    }
    if ((TRANSFORM_KEYS as readonly string[]).includes(name)) {
      continue;
    }
    expressionConstants[name] = () => instance[name];
  }
  for (const name of errorBoundaryNames) {
    if (!(TRANSFORM_KEYS as readonly string[]).includes(name)) {
      expressionConstants[name] ??= () => instance[name];
    }
  }
  for (const name of LINALG_NAMES) {
    if (!(TRANSFORM_KEYS as readonly string[]).includes(name)) {
      expressionConstants[name] = () => instance[name];
    }
  }
  if (originalSurface.fraction === mathFunctions.fraction) {
    expressionConstants.fraction = () => instance.fraction;
  }
  for (const name of [
    'equal',
    'unequal',
    'equalScalar',
    'deepEqual',
    'compare',
    'larger',
    'smaller',
    'largerEq',
    'smallerEq',
  ] as const) {
    expressionConstants[name] = () => instance[name];
  }
  for (const name of [
    'arg',
    'conj',
    'im',
    're',
    'sin',
    'cos',
    'tan',
    'asin',
    'acos',
    'atan',
  ] as const) {
    if (originalSurface[name] === mathFunctions[name])
      expressionConstants[name] = () => instance[name];
  }
  if (Object.hasOwn(flat, 'version')) expressionConstants.version = () => instance.version;
  // `config` inside an expression is the instance's config function (#1562):
  // `evaluate('config()')` reads the fields and
  // `evaluate('config({number: "Fraction"})')` updates that instance.
  expressionConstants.config = () => instance.config;
  // #1587: the expression scope's erf rejects a BigNumber argument, as the
  // mathjs scope does; the direct instance call keeps its BigNumber extension.
  expressionConstants.erf = () =>
    createCompatErfExpression(mathFunctions.erf as (...args: unknown[]) => unknown);

  // #1787: the arithmetic and bitwise functions come from the mathjs factories, built for
  // this instance on the first read of one of them.
  // `multiply`, `divide`, `pow` and `norm` are functions of the linear-algebra scope (#1791).
  const dispatchNames: ReadonlySet<string> = new Set(
    MATHJS_DISPATCH_NAMES.filter((name) => !(LINALG_NAMES as readonly string[]).includes(name))
  );
  let dispatchBundle: Record<string, unknown> | undefined;
  // #1787: the mathjs signature table of a function orders the `expected:` list of its
  // dispatch errors; the bundle is built on the first error that needs it.
  const mathjsTable = (name: string): unknown => {
    dispatchBundle ??= createMathjsDispatchBundle(instance, allFactories, { ...currentConfig });
    return dispatchBundle[name];
  };
  const instanceMatrixCtors = {
    DenseMatrix: compatMatrixConstructors.DenseMatrix,
    SparseMatrix: compatMatrixConstructors.SparseMatrix,
    ImmutableDenseMatrix: compatMatrixConstructors.ImmutableDenseMatrix,
  };
  const dispatchFunction = (key: string): unknown =>
    createMathjsDispatchFunction(
      key,
      () => mathjsTable(key),
      {
        decimal: (value) => new instanceBigNumberClass(String(value)),
        result: (result) =>
          adoptCompatMatrix(
            compatDecimalResult(result, instanceBigNumberClass),
            instanceMatrixCtors
          ),
        matrix: (value) => promoteToCompatMatrix(value, instanceMatrixCtors),
      },
      instanceConfigScope
    );
  for (const name of dispatchNames) expressionConstants[name] = () => instance[name];

  /** The config-scoped wrapper of a surfaced function, built on first read. */
  const buildConfigWrapper = (key: string, raw: (...args: unknown[]) => unknown): unknown => {
    const wrapped = wrapWithInstanceConfig(
      raw,
      currentConfig,
      usesOverlay,
      instanceBigNumberClass,
      { name: key, mathjsTable }
    );
    return Object.prototype.hasOwnProperty.call(UNARY_NUMBER_FAST_PATH, key)
      ? withNumberFront(
          raw,
          UNARY_NUMBER_FAST_PATH[key as keyof typeof UNARY_NUMBER_FAST_PATH],
          wrapped
        )
      : wrapped;
  };
  const buildWrapper = (key: string, raw: (...args: unknown[]) => unknown): unknown =>
    dispatchNames.has(key)
      ? dispatchFunction(key)
      : buildConfigWrapper(
          key,
          key === 'polynomialRoot' ? allFactories.createPolynomialRoot(instance) : raw
        );
  const isLazy = (key: string, value: unknown): value is (...args: unknown[]) => unknown =>
    typeof value === 'function' &&
    key !== 'config' &&
    key !== 'create' &&
    key !== 'chain' &&
    key !== 'format';

  inheritedKeys.forEach((key, index) => {
    const value = flat[key];
    const level = levels[Math.floor(index / perLevel)] as Record<string, unknown>;
    definePrototypeAccessor(
      level,
      key,
      isLazy(key, value)
        ? () =>
            SELF_SCOPED_FUNCTION_KEYS.has(key)
              ? value
              : buildWrapper(key, value as (...args: unknown[]) => unknown)
        : () => value,
      instance
    );
  });

  for (const key of flatKeys) {
    if (!parityNames.has(key)) continue;
    const readConstant = Object.hasOwn(constantReaders, key) ? constantReaders[key] : undefined;
    if (readConstant) {
      Object.defineProperty(instance, key, {
        value: readConstant(),
        writable: true,
        enumerable: true,
        configurable: true,
      });
      if (key !== 'Infinity' && key !== 'NaN') expressionConstants[key] = () => instance[key];
      continue;
    }
    const value = flat[key];
    if (!isLazy(key, value)) {
      Object.defineProperty(instance, key, {
        value,
        writable: true,
        enumerable: true,
        configurable: true,
      });
      continue;
    }
    // Lazy + memoized own key: the config-scoped wrapper is built on first access,
    // then the accessor is replaced by a plain data property so `math.add === math.add`
    // and later reads cost nothing. Assigning `math.add = ...` replaces it as before.
    const raw = value;
    let cached: unknown;
    const replaceWith = (v: unknown): void => {
      cached = v;
      // A frozen or sealed instance cannot be redefined; the closure cache then
      // serves every later read (identity still holds).
      if (!Object.isExtensible(instance)) return;
      try {
        Object.defineProperty(instance, key, {
          value: v,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      } catch {
        /* non-configurable: keep serving from the closure */
      }
    };
    Object.defineProperty(instance, key, {
      enumerable: true,
      configurable: true,
      get() {
        if (cached === undefined) {
          replaceWith(
            SELF_SCOPED_FUNCTION_KEYS.has(key)
              ? raw
              : buildWrapper(key, raw as (...args: unknown[]) => unknown)
          );
        }
        return cached;
      },
      set(v: unknown) {
        // A frozen instance is read-only, as for a data property.
        if (Object.isFrozen(instance)) {
          throw new TypeError(`Cannot assign to read only property '${key}' of object`);
        }
        replaceWith(v);
      },
    });
  }

  // The mathjs instance API below assigns its names. The parity names among them
  // (import, evaluate, compile, ...) become own keys; compileExpr is not a mathjs name,
  // so its assignment goes to the setter of its prototype level.

  // Only the parser of the functions namespace is bound to the instance: a parser that
  // the caller supplies stays as given (#1250).
  patchCompatUnitDenormalize(localUnits.Unit, {
    // The mathjs `divideScalar` of the instance (#1787): complex.js division keeps a
    // complex magnitude to the last digit (#1784).
    divideScalar: (a, b) => (instance.divideScalar as (x: unknown, y: unknown) => unknown)(a, b),
    multiplyScalar: (a, b) =>
      (instance.multiplyScalar as (x: unknown, y: unknown) => unknown)(a, b),
    pow: (base, exponent) => (instance.pow as (x: unknown, y: unknown) => unknown)(base, exponent),
  });

  instance.BigNumber = instanceBigNumberClass;
  instance.Matrix = compatMatrixConstructors.Matrix;
  instance.DenseMatrix = compatMatrixConstructors.DenseMatrix;
  instance.SparseMatrix = withSparseConstructorTolerance(
    compatMatrixConstructors.SparseMatrix,
    readSparseTolerances
  );
  instance.ImmutableDenseMatrix = compatMatrixConstructors.ImmutableDenseMatrix;
  instance.FibonacciHeap = compatMatrixConstructors.FibonacciHeap;
  const canonicalI = new CompatComplexBase(0, 1);
  instance.i = canonicalI;
  instance.Complex = instanceSymbols.Complex;
  flat.i = canonicalI;
  wireMathjsInstanceApi(
    instance as Record<string, unknown>,
    currentConfig,
    flat.parser === functionsNamespace.parser,
    flat.parse === functionsNamespace.parse && typeof flat.parse === 'function',
    expressionConstants,
    new Set(
      ['random', 'randomInt', 'pickRandom'].filter(
        (name) => originalSurface[name] === functionsNamespace[name]
      )
    )
  );

  // #1787: the dispatch bundle follows the config of the instance.
  (instance.on as (event: string, callback: (...args: unknown[]) => void) => void)(
    'config',
    (current) => {
      if (dispatchBundle) (dispatchBundle.config as (options: unknown) => unknown)(current);
    }
  );

  // GC12 — fluent chain API after the instance API is wired (typed, on, format).
  const chainApi = createChain(instance, {
    format: (value, options) =>
      (instance.format as (v: unknown, o?: Record<string, unknown>) => string)(
        value,
        options as Record<string, unknown> | undefined
      ),
    typed: chainTypedFromInstance(instance.typed),
    on: instance.on as (event: string, callback: (...args: unknown[]) => void) => void,
  });
  instance.chain = chainApi.chain;
  if (flat.Chain === functionsNamespace.Chain) instance.Chain = chainApi.Chain;

  bindInstanceSerialization(instance as Parameters<typeof bindInstanceSerialization>[0]);

  // mathjs shares error constructors on the module and on each instance (#G12 F4, #1773).
  instance.DimensionError = instanceSymbols.DimensionError;
  instance.ArgumentsError = instanceSymbols.ArgumentsError;
  instance.IndexError = instanceSymbols.IndexError;

  // Arity / BigNumber guards must wrap the config-scoped seeded `random`, not the
  // module typed-function (re-apply after wiring — own-key materialisation bypasses `flat`) (#1773).
  if (typeof instance.random === 'function') {
    const guardedRandom = createCompatRandomInstance(
      instance.random as (...args: unknown[]) => unknown
    );
    instance.random = guardedRandom;
    flat.random = guardedRandom;
    expressionConstants.random = () => instance.random;
  }

  return instance as unknown as MathInstance;
}

/**
 * All available factory functions
 *
 * Use with `create(all)` to get a fully-featured math instance.
 */
export { all };

// The default-instance wrappers of named-instance-exports.ts build their lazy
// instance through `create` and `all`; bind them here so that module keeps no
// import of this one (runtime or type-only). Architecture docs pin 2 runtime
// cycles; the bind types live in compat-types.ts.
bindDefaultInstanceSource(create, all);
bindMathjsFactorySetSource(create);

// =============================================================================
// Re-exports for direct use
// =============================================================================
// The definitions live in named-instance-exports.ts: this file is where every
// parallel PR used to add a wrapper or a re-export, so it stayed the conflict
// hotspot. Add a new wrapper group as its own file and re-export it here, or
// extend the matching group file.

export { Chain, chain, compile, config, evaluate, parse, parser };

export { pickRandom, random, randomInt };

export {
  namedBin as bin,
  namedOct as oct,
  namedHex as hex,
  namedFormat as format,
  namedPrint as print,
  namedCompatString as string,
  namedSetUnion as setUnion,
  namedSetCartesian as setCartesian,
  namedSetDifference as setDifference,
  namedSetDistinct as setDistinct,
  namedSetIntersect as setIntersect,
  namedSetIsSubset as setIsSubset,
  namedSetMultiplicity as setMultiplicity,
  namedSetPowerset as setPowerset,
  namedSetSize as setSize,
  namedSetSymDifference as setSymDifference,
  namedCompareText as compareText,
  namedEqualText as equalText,
  namedToBest as toBest,
  namedPermutations as permutations,
  namedCombinations as combinations,
  namedCombinationsWithRep as combinationsWithRep,
  namedLgamma as lgamma,
  namedRange as range,
  namedZeta as zeta,
};

export { docs };

export { typed };

export {
  AccessorNode,
  ArrayNode,
  AssignmentNode,
  BlockNode,
  ConditionalNode,
  ConstantNode,
  FunctionAssignmentNode,
  FunctionNode,
  IndexNode,
  Node,
  ObjectNode,
  OperatorNode,
  ParenthesisNode,
  Parser,
  RangeNode,
  RelationalNode,
  SymbolNode,
  help,
  reviver,
} from './named-instance-exports.js';

export {
  namedIdentity as identity,
  namedOnes as ones,
  namedZeros as zeros,
} from './named-dispatch-exports.js';

export { compatReplacer as replacer } from './serialization.js';
export { compatMathjsSolveODE as solveODE };

// #1791 / #1843: the mathjs 15.3.0 linear algebra (see mathjs-linalg/scope.ts). The explicit
// export shadows the star exports of the same names below.
export {
  cross,
  ctranspose,
  det,
  dot,
  eigs,
  expm,
  inv,
  kron,
  lsolve,
  lsolveAll,
  lup,
  lusolve,
  lyap,
  pinv,
  qr,
  rotate,
  rotationMatrix,
  schur,
  slu,
  sqrtm,
  sylvester,
  trace,
  transpose,
  usolve,
  usolveAll,
} from './mathjs-linalg/named.js';

export {
  namedDistance as distance,
  namedIntersect as intersect,
} from './mathjs-geometry-parity.js';

export { namedConcat as concat } from './named-dispatch-exports.js';
export * from './named-symbols.js';
export * from './native-factory-exports.js';
export * from './constant-factory-exports.js';
export { namedDiag as diag } from './named-dispatch-exports.js';
export {
  namedCompareNatural as compareNatural,
  namedCount as count,
  namedErf as erf,
  namedGamma as gamma,
  namedNumber as number,
  namedNumeric as numeric,
} from './named-dispatch-exports.js';
export * from './named-physical-constants.generated.js';

// Mathematical functions shared with the functions package: one name per line, in
// sorted order, in function-reexports.ts so parallel additions don't conflict.
export { compatFlatten as flatten } from './compat-flatten.js';
export * from './function-reexports.js';
export {
  namedPolynomialRoot as polynomialRoot,
  namedReshape as reshape,
} from './named-dispatch-exports.js';
export {
  namedCompatMatrixFromColumns as matrixFromColumns,
  namedCompatMatrixFromRows as matrixFromRows,
};

export {
  corr,
  namedCumsum as cumsum,
  namedMax as max,
  namedMean as mean,
  namedMedian as median,
  namedMin as min,
  namedMode as mode,
  namedProd as prod,
  namedStd as std,
  namedSum as sum,
  namedVariance as variance,
} from './named-dispatch-exports.js';

// #1799: the named functions that can reach a native ParseError, NumericError
// or DomainError, wrapped so that they throw the mathjs error.
export * from './error-boundary-exports.js';

// #1790, #1846: the named symbolic functions are the members of the default instance.
export * from './symbolic-algebra-exports.js';

// G02 (#1550, #1583, #1588): the named mathjs-shaped adapters shadow the native
// re-exports above (an explicit export wins over a star export).
export { compatArgDefault as arg };
export {
  namedAtan2 as atan2,
  namedBigint as bigint,
  namedBoolean as boolean,
} from './named-dispatch-exports.js';

// These four names are also star-exported by ./shims.js (the G03 sign-predicate
// wrappers). The explicit re-export keeps the functions implementation winning,
// exactly as the previous explicit block in this file did.
export { isInteger, isNegative, isPositive, isPrime, isZero } from './shims.js';

// #1787, #1848: the named arithmetic, bitwise and relational functions are the functions
// of the default instance, as in mathjs. The explicit re-export shadows the native and shim
// star exports.
export {
  abs,
  add,
  addScalar,
  compare,
  deepEqual,
  equal,
  equalScalar,
  larger,
  largerEq,
  smaller,
  smallerEq,
  unequal,
  bitAnd,
  bitNot,
  bitOr,
  bitXor,
  cbrt,
  ceil,
  cube,
  divide,
  divideScalar,
  dotDivide,
  dotMultiply,
  dotPow,
  exp,
  expm1,
  fix,
  floor,
  gcd,
  hypot,
  invmod,
  lcm,
  leftShift,
  log,
  log10,
  log1p,
  log2,
  mod,
  multiply,
  multiplyScalar,
  norm,
  resize,
  fft,
  ifft,
  num,
  den,
  nthRoot,
  pow,
  rightArithShift,
  rightLogShift,
  round,
  sign,
  sqrt,
  square,
  subtract,
  subtractScalar,
  unaryMinus,
  unaryPlus,
  xgcd,
  mad,
  namedSin as sin,
  namedCos as cos,
  namedTan as tan,
  namedCot as cot,
  namedSec as sec,
  namedCsc as csc,
  namedAsin as asin,
  namedAcos as acos,
  namedAtan as atan,
  namedAcot as acot,
  namedAsec as asec,
  namedAcsc as acsc,
  namedSinh as sinh,
  namedCosh as cosh,
  namedTanh as tanh,
  namedCoth as coth,
  namedSech as sech,
  namedCsch as csch,
  namedAsinh as asinh,
  namedAcosh as acosh,
  namedAtanh as atanh,
  namedAcoth as acoth,
  namedAsech as asech,
  namedAcsch as acsch,
} from './named-dispatch-exports.js';

type UnitMagnitude = number | ConfiguredBigNumber | MathjsFraction;

/** Construct or clone a unit using the MathJS scalar signatures. */
// Both parse a unit string: a native `UnitParseError` leaves as the mathjs
// plain `SyntaxError`, as on a `create(all)` instance (#1843).
function forwardDefaultUnit(name: 'unit' | 'createUnit', args: unknown[]): unknown {
  return Reflect.apply(
    defaultInstanceMember(name) as (...values: unknown[]) => unknown,
    undefined,
    args
  );
}

function copyFunctionMetadata(
  target: (...args: never[]) => unknown,
  source: (...args: never[]) => unknown
): void {
  for (const key of Reflect.ownKeys(source)) {
    if (key === 'length' || key === 'name' || key === 'prototype') continue;
    const descriptor = Object.getOwnPropertyDescriptor(source, key);
    if (descriptor) Object.defineProperty(target, key, descriptor);
  }
  Object.defineProperty(target, 'length', { value: source.length });
  Object.defineProperty(target, 'name', { value: source.name });
}

const namedUnit = withMathjsErrors(function namedUnit(...args: unknown[]) {
  return forwardDefaultUnit('unit', args);
}) as {
  (value: string | UnitMagnitude | UnitInstance): UnitInstance;
  (value: UnitMagnitude | Complex, unit: string | UnitInstance): UnitInstance;
} & typeof mathFunctions.unit;
copyFunctionMetadata(namedUnit, mathFunctions.factory_compatBridge.unit);
const namedCreateUnit = withMathjsErrors(function namedCreateUnit(...args: unknown[]) {
  return forwardDefaultUnit('createUnit', args);
}) as typeof mathFunctions.createUnit;
copyFunctionMetadata(namedCreateUnit, mathFunctions.factory_compatBridge.createUnit);
export { namedUnit as unit, namedCreateUnit as createUnit };

// Re-export all shims for direct import
export { namedAnd as and, namedOr as or, namedXor as xor } from './named-dispatch-exports.js';
export * from './shims.js';
export { isComplex_ as isComplex } from './shims.js';
export { shims } from './shims-namespace.js';

export { BigNumber } from './bignumber.js';

// Re-export core types
export {
  isBigNumber,
  isNumber,
  I,
  COMPLEX_ZERO,
  COMPLEX_ONE,
  FRACTION_ZERO,
  FRACTION_ONE,
  BIGNUMBER_ZERO,
  BIGNUMBER_ONE,
  BIGNUMBER_PI,
  BIGNUMBER_E,
} from '@danielsimonjr/mathts-core';

/** mathjs 15.3.0 fraction.js constructor with metadata (#1779). */
export { mathjsFractionClass as Fraction, isMathjsFraction, type MathjsFraction };
/** True for mathjs-tagged fraction.js values or MathTS core `Fraction` instances. */
export function isFraction(value: unknown): value is MathjsFraction {
  return isMathjsFraction(value) || isCoreFraction(value);
}

export { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';

const namedSparseTolerance = () => moduleDefaults;
const namedSparse = /* #__PURE__ */ withSparseFactoryTolerance(shims.sparse, namedSparseTolerance);
const namedMatrix = /* #__PURE__ */ withSparseFactoryTolerance(
  shims.matrix,
  namedSparseTolerance,
  true
);
export { namedSparse as sparse, namedMatrix as matrix };

// Re-export parallel utilities
export { computePool } from '@danielsimonjr/mathts-parallel';

/** Default mathjs instance (`defaultInstance.js` redirect in the unit-test harness). */
// Capture defaults at import time, as with the previous eager default instance.
const defaultInstanceConfig = readCompatibilityDefaults();
let sparseBignumber: ((value: unknown) => unknown) | undefined;
const defaultMathInstance = /* #__PURE__ */ lazyDefaultObject(() => {
  const instance = create(all, defaultInstanceConfig);
  sparseBignumber = instance.bignumber as (value: unknown) => unknown;
  return instance;
});
setCompatSparseBignumberFactory((value) => {
  const convert = sparseBignumber ?? defaultMathInstance.bignumber;
  return (convert as (operand: unknown) => unknown)(value);
});
export default defaultMathInstance;

export { compatTo as to };
