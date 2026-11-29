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

import { compatMatrixConstructors, instanceSymbols } from './instance-symbols.js';
import { setCompatSparseBignumberFactory } from './compat-sparse-matrix.js';
import * as allFactories from './all-factories.js';
import { shims, createCompatPow } from './shims.js';
import {
  BigNumber as CompatBigNumberCtor,
  compatDecimalResult,
  createCompatBignumberShim,
  promoteBooleanScalarsForBigNumber,
  type CompatDecimalBigNumberCtor,
} from './bignumber.js';
import {
  createCompatDiag,
  createInstanceBigNumberClass,
  normalizeCompatRangeResult,
} from './compat-bignumber-instance.js';
import {
  createCompatBigintStatisticsReducer,
  createCompatEmptySum,
  createCompatMap,
  createCompatMatrixFromFunction,
  createCompatMatrixFromRows,
  compareMixedTypes,
  createCompatMixedTypeReducer,
  createCompatConcat,
  createCompatRangeDispatch,
  createCompatReshape,
  createCompatSum,
  guardCompatRangeZeroStep,
  normalizeCompatRotationMatrix,
  withMixedTypeVariadicMaxMin,
} from './mathjs-parity-1785-surfaces.js';
import { TRANSFORM_KEYS } from './g13-transforms.js';
import { configuredMathjsConstant } from './instance-constants.js';
import { withCompatLog2BigNumberExact } from './compat-log2-bignumber.js';
import {
  compatDecimalTrigAcosh,
  compatDecimalTrigAcot,
  compatDecimalTrigAcoth,
  compatDecimalTrigAcsc,
  compatDecimalTrigAcsch,
  compatDecimalTrigAsin,
  compatDecimalTrigAsinh,
  compatDecimalTrigCsc,
  compatDecimalTrigCsch,
  compatDecimalTrigSec,
  compatDecimalTrigSech,
  compatDecimalTrigSin,
  compatDecimalTrigCos,
  compatDecimalTrigCosh,
  compatDecimalTrigSinh,
  compatDecimalTrigCot,
  compatDecimalTrigCoth,
  createCompatBigNumberTrigWrap,
} from './compat-bignumber-trig.js';
import { applyG08CompatOverrides } from './g08-inverse-hyperbolic-compat.js';
import { compatFreqz, compatZpk2tf } from './compat-signal-factories.js';
import { MATHJS_PARITY_NAMES } from './parity-names.generated.js';
import { COMPAT_INTERNAL_NAMES, type CompatInternalName } from './internal-names.generated.js';
import { createPrototypeLevels, definePrototypeAccessor } from './instance-layout.js';
import { UNARY_NUMBER_FAST_PATH, type UnaryNumberFastPath } from './unary-fast-path.js';
import { chainTypedFromInstance, createChain } from './chain-create.js';
import { normalizeInstanceFormatOptions } from './fraction-format-parity.js';
import { CompatComplexBase, toCompatComplex } from './mathjs-complex-prototype.js';
import { assertValidCreateFactories, isCompatFactory } from './create-factory-validation.js';
import { deepFlatten } from '@danielsimonjr/mathts-core/internal';
import { compatConstantReaders, type CompatConstantName } from './instance-constants.js';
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
  type TypedFunction,
} from '@danielsimonjr/mathts-core';
import {
  isMathjsFraction,
  mathjsFractionClass,
  type MathjsFraction,
} from './mathjs-fraction-class.js';
import {
  isCompatMathInstance,
  wireMathjsInstanceApi,
  type CompatExpressionLayers,
  type WiredCompatInstance,
} from './instance-api.js';
import {
  applyMathjsErrorBoundaries,
  applySelectedBundleErrorBoundaries,
  withMathjsErrors,
} from './error-mapping.js';
import { bindInstanceSerialization } from './serialization.js';
import { wrapCompatUnitSources } from './mathjs-unit.js';
import { withMathjsComplexBinary } from './mathjs-complex.js';
import { patchCompatUnitDenormalize } from './patch-unit-denormalize.js';
import {
  wrapEqualForMathjsFraction,
  wrapUnequalForMathjsFraction,
} from './mathjs-fraction-relational.js';
import { wrapMultiplyScalarForMathjsFraction } from './mathjs-fraction-unary-predicates.js';
import { createG07LogicalParity } from './g07-logical-parity.js';
import {
  compareMathjsFractionSign,
  createCompatBernoulli,
  createCompatCompare,
  createCompatPinv,
} from './mathjs-parity-g06.js';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { factory_compare } from '@danielsimonjr/mathts-functions';
import {
  createCompatArg,
  createCompatErfExpression,
  createCompatExpm,
  createCompatGammaBigNumberGuard,
  createCompatMad,
  createCompatMathjsStatistics,
  createForeignScalarConverter,
  isComplexLike as g02IsComplexLike,
  keepSurface,
  tooManyArgumentsError,
  withComplexOrderingGuard,
  withConvertedScalars,
  withCountBoolean,
  withFixedArity,
  withIdentityValidation,
  withMaxArity,
  withRoundDigitsGuard,
  withSingleNumericStringGuard,
  withFractionRejection,
  withInvalidNumericStringGuard,
  withRawSingleValue,
  withReductionDim0ScalarReturn,
  withStatisticsEmptyCollectionThrow,
  withStatisticsMultiCollectionGuard,
  withBigIntStatisticsStrings,
  withCompatComplexResult,
} from './mathjs-parity-g02.js';
import {
  bindCompatMatrixPromotion,
  inheritMatrixDatatype,
  promoteToCompatMatrix,
} from './compat-matrix-model.js';
import {
  createCompatNumeric,
  createCompatRandomInstance,
  withBitNotIntegerMessage,
  withCompatBitNotInfiniteBigNumber,
  withCompatBitShiftBigNumberParity,
  withCompatBitwiseInfiniteBigNumberBinary,
  withMathjsNormMatrixRules,
  withMatrixMapHintOnUnary,
} from './mathjs-parity-errors.js';
import { isComplex, isUnit } from '@danielsimonjr/mathts-core';
import { createCompatSubsetG09, installG09BridgeMatrixSubsetPatch } from './mathjs-parity-g09.js';
import { bindMathjsFactorySetSource } from './mathjs-parity-set.js';
import { compatMathjsEigs } from './eigs-mathjs.js';
import {
  compatMathjsLyap,
  compatMathjsSchur,
  compatMathjsSolveODE,
  compatMathjsSylvester,
} from './mathjs-parity-g05.js';
import {
  bindDefaultInstanceSource,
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
  xgcd as namedXgcd,
  string as namedCompatString,
  g18InstanceOverrides,
  zeta as namedZeta,
  symbolicEqual as namedSymbolicEqual,
  range as namedRange,
} from './named-instance-exports.js';
import {
  factoryMaxUnits,
  factoryMinUnits,
  factorySignUnits,
  wrapUnitExtrema,
} from './unit-relational.js';
import {
  compatStatisticsFactories,
  createCompatCompareNatural,
  createCompatMathjsCorr,
  createCompatMathjsMedian,
  createCompatMathjsQuantileSeq,
  createCompatRelationalOps,
  withCompareInstanceBigNumberResult,
  withCompareNaturalBigintParity,
  withFractionScalarOrdering,
  withCompareTextInvalidMix,
  withConvertedRelationalScalars,
  withCompatInstanceConfig,
  withCumsumMathjsParity,
  withCumsumUnaryPlusConversion,
  withEqualTextBigNumberRejection,
  withEqualTextInvalidMix,
  withMadInvalidTypeGuard,
  withMeanMathjsParity,
  withMedianBigintReturn,
  withMedianMathjsFractionReturn,
  withMedianMathjsParity,
  withModeEmptyGuard,
  withProdDimUnsupported,
  withRelationalBinaryArity,
  withStdVarianceMathjsParity,
  withSumEmptyArrayZero,
} from './mathjs-parity-g1788.js';

// =============================================================================
// Configuration
// =============================================================================

/**
 * The shared functions runtime config that `config()` forwards to and merges back.
 */
type RuntimeConfig = ReturnType<typeof mathFunctions.config>;

/**
 * mathjs-compatible configuration interface.
 *
 * Every runtime key is here (`relTol`, `absTol`, `numberFallback`, `predictable`,
 * `legacySubset`, ...), because `config()` returns the merged functions config: a
 * narrower type hid keys the returned object always carries.
 */
export interface MathJSConfig extends Partial<RuntimeConfig> {
  /** Numeric precision for BigNumber (default: 64) */
  precision?: number;
  /** Matrix type: 'Matrix' or 'Array' */
  matrix?: 'Matrix' | 'Array';
  /** Number type for parsing */
  number?: RuntimeConfig['number'];
  /** Epsilon for floating point comparisons (mathjs < 13; superseded by `relTol`) */
  epsilon?: number;
  /** Predictable random seed */
  randomSeed?: string | null;
}

/**
 * Default configuration
 */
const defaultConfig: MathJSConfig = {
  precision: 64,
  matrix: 'Matrix',
  number: 'number',
  epsilon: 1e-12,
  randomSeed: null,
};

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
  xgcd: typeof namedXgcd;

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
const withBigNumberPrecision = (precision: number, build: () => unknown): unknown =>
  mathFunctions.runWithConfig({ precision }, build);
const compatArgDefault = createCompatArg(
  mathFunctions.arg as (...args: unknown[]) => unknown,
  CompatBigNumberCtor,
  () => defaultConfig.precision ?? 64,
  withBigNumberPrecision,
  () => Math.PI
);
const compatExpm = withMathjsErrors(
  createCompatExpm(
    mathFunctions.expm as (...args: unknown[]) => unknown,
    mathFunctions.matrix as (...args: unknown[]) => unknown
  )
);
const compatMad = createCompatMad({
  subtract: shims.subtract as (...args: unknown[]) => unknown,
  abs: shims.abs as (...args: unknown[]) => unknown,
  add: shims.add as (...args: unknown[]) => unknown,
  divide: shims.divide as (...args: unknown[]) => unknown,
  compare: ((a: unknown, b: unknown) => {
    const left = convertForeignScalar(a);
    const right = convertForeignScalar(b);
    if (
      (typeof left === 'object' &&
        left !== null &&
        (left as { isFraction?: boolean }).isFraction) ||
      (typeof right === 'object' &&
        right !== null &&
        (right as { isFraction?: boolean }).isFraction)
    ) {
      return compareMathjsFractionSign(left, right);
    }
    return (mathFunctions.compare as (x: unknown, y: unknown) => unknown)(left, right);
  }) as (...args: unknown[]) => unknown,
  unaryPlus: mathFunctions.factory_unaryPlus as (...args: unknown[]) => unknown,
  convert: convertForeignScalar,
});

/** Fast-path forwarder for binary numeric scalar ops (add/subtract/multiply, #735). */
function bindBinaryNumericShim<T extends (...args: unknown[]) => unknown>(
  fn: T,
  op: 0 | 1 | 2,
  BigNumberCtor: typeof CompatBigNumberCtor = CompatBigNumberCtor
): T {
  const slow = (args: unknown[]) =>
    compatDecimalResult(
      fn(
        ...promoteBooleanScalarsForBigNumber(args, BigNumberCtor, { promoteTrailingBoolean: true })
      ),
      BigNumberCtor
    );
  const bound = (op === 0
    ? function (...args: unknown[]) {
        return args.length === 2 && typeof args[0] === 'number' && typeof args[1] === 'number'
          ? args[0] + args[1]
          : slow(args);
      }
    : op === 1
      ? function (...args: unknown[]) {
          return args.length === 2 && typeof args[0] === 'number' && typeof args[1] === 'number'
            ? args[0] - args[1]
            : slow(args);
        }
      : function (...args: unknown[]) {
          return args.length === 2 && typeof args[0] === 'number' && typeof args[1] === 'number'
            ? args[0] * args[1]
            : slow(args);
        }) as unknown as T;
  copyFunctionSurface(fn, bound);
  return bound;
}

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

/** Hot scalar ops skip lazy config wrappers (#735); still per-instance refs. */
const HOT_SCALAR_SHIM_KEYS = new Set(['add', 'subtract', 'multiply']);
/** Already applies `runWithConfig` / parity logic — skip the generic wrapper (#1780). */
const SELF_SCOPED_FUNCTION_KEYS = new Set([
  'bignumber',
  // #1788 relational + statistics: `scopeInstanceConfig` / factory paths
  'equal',
  'unequal',
  'equalScalar',
  'deepEqual',
  'compare',
  'compareNatural',
  'larger',
  'smaller',
  'largerEq',
  'smallerEq',
  'mean',
  'median',
  'std',
  'variance',
  'sum',
  'cumsum',
  'prod',
  'mode',
  'quantileSeq',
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

function withCoercedNumberConfigScalar<T extends (...args: unknown[]) => unknown>(
  fn: T,
  config: MathJSConfig
): T {
  const wrapped = ((...args: unknown[]) =>
    coerceBigNumberResultForNumberMode(config, args, fn(...args))) as T;
  copyFunctionSurface(fn, wrapped);
  return wrapped;
}

function wrapWithInstanceConfig<T extends (...args: unknown[]) => unknown>(
  fn: T,
  currentConfig: MathJSConfig,
  usesOverlay: () => boolean,
  BigNumberCtor: CompatDecimalBigNumberCtor = CompatBigNumberCtor
): T {
  const wrapped = function (this: unknown, a: unknown, b: unknown) {
    const construct = new.target;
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
    if (!usesOverlay()) {
      return finish(invoke());
    }
    return finish(mathFunctions.runWithConfig(currentConfig, invoke));
  };
  copyFunctionSurface(fn, wrapped);
  return wrapped as T;
}

/**
 * Copies every enumerable name of `factories`, own and inherited. A compat instance
 * passed as `factories` keeps most names on prototype levels (#1200), which a spread
 * of own keys misses.
 *
 * @param factories - The namespace to copy.
 * @returns A plain object with every enumerable name of `factories`.
 */
function surfaceOf(factories: CompatFactoryInput): Record<string, unknown> {
  const surface: Record<string, unknown> = {};
  for (const key in factories) surface[key] = Reflect.get(factories, key);
  return surface;
}

/**
 * Create a MathTS instance with mathjs-compatible API
 *
 * @param factories - Factory functions to include (use `all` for the full
 *   `@danielsimonjr/mathts-functions` surface; defaults to `all`)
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
  factories: CompatFactoryInput = all,
  config: Partial<MathJSConfig> = {}
): MathInstance {
  bindCompatMatrixPromotion({
    DenseMatrix: compatMatrixConstructors.DenseMatrix,
    SparseMatrix: compatMatrixConstructors.SparseMatrix,
    ImmutableDenseMatrix: compatMatrixConstructors.ImmutableDenseMatrix,
  });

  const canonical =
    factories === all ||
    Object.getOwnPropertyDescriptor(factories, fullFactoryBundle)?.value === true;
  if (!canonical) {
    const selected = mathFunctions.factory_compatBridge.tryCreateFactoryBundle(factories, config);
    if (selected !== undefined) {
      applySelectedBundleErrorBoundaries(selected as Record<string, unknown>);
      return selected as MathInstance;
    }
    const explicitConfig = arguments.length >= 2;
    const rejectNonFactoryImports =
      (explicitConfig || Array.isArray(factories)) && !isCompatMathInstance(factories);
    if (rejectNonFactoryImports) {
      assertValidCreateFactories(factories);
    }
  }

  const defaultsAtCreate: MathJSConfig = {
    ...mathFunctions.config(),
    ...defaultConfig,
  };
  const configBaseline: MathJSConfig = {
    ...defaultsAtCreate,
    ...config,
  };
  const createdWithCustomConfig = instanceConfigUsesOverlay(configBaseline, defaultsAtCreate);
  const currentConfig: MathJSConfig = { ...configBaseline };

  const g02StatisticsDeps = {
    add: mathFunctions.add as (...args: unknown[]) => unknown,
    subtract: mathFunctions.subtract as (...args: unknown[]) => unknown,
    multiply: mathFunctions.multiply as (...args: unknown[]) => unknown,
    divide: mathFunctions.divide as (...args: unknown[]) => unknown,
    sqrt: mathFunctions.sqrt as (...args: unknown[]) => unknown,
    matrix: mathFunctions.matrix as (data: unknown, storage?: string) => unknown,
    mapSlices: mathFunctions.mapSlices as (
      data: unknown,
      dim: number,
      fn: (slice: unknown) => unknown
    ) => unknown,
  };
  const compatStd = withCompatComplexResult(
    withStdVarianceMathjsParity(
      'std',
      createCompatMathjsStatistics(
        'std',
        mathFunctions.factory_std as (...args: unknown[]) => unknown,
        g02StatisticsDeps
      )
    )
  );
  const compatVariance = withCompatComplexResult(
    withStdVarianceMathjsParity(
      'variance',
      createCompatMathjsStatistics(
        'variance',
        mathFunctions.factory_variance as (...args: unknown[]) => unknown,
        g02StatisticsDeps
      )
    )
  );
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

  // G06 (#1554): pinv and bernoulli keep BigNumber / Fraction / Complex inputs;
  // compare rejects a Complex operand the mathjs way. All compat-only adapters.
  // mathjs 15.3.0 `to` broadcasts over Array and Matrix; the functions `to` is scalar-only.
  const compatTo = mathFunctions.factory_compatBridge.compatFactoryExports().createTo({
    typed: mathFunctions.factory_compatBridge.createCompatTyped(),
    matrix: shims.matrix as Parameters<
      ReturnType<typeof mathFunctions.factory_compatBridge.compatFactoryExports>['createTo']
    >[0]['matrix'],
  }) as (...args: unknown[]) => unknown;
  const compatPinv = createCompatPinv(mathFunctions.pinv as (...args: unknown[]) => unknown, {
    convert: convertForeignScalar,
    divide: shims.divide as (...args: unknown[]) => unknown,
    equal: mathFunctions.equal as (...args: unknown[]) => unknown,
    inv: mathFunctions.inv as (...args: unknown[]) => unknown,
    deepEqual: mathFunctions.deepEqual as (...args: unknown[]) => unknown,
    dotDivide: mathFunctions.dotDivide as (...args: unknown[]) => unknown,
    dot: mathFunctions.dot as (...args: unknown[]) => unknown,
    ctranspose: mathFunctions.ctranspose as (...args: unknown[]) => unknown,
    multiply: shims.multiply as (...args: unknown[]) => unknown,
    add: shims.add as (...args: unknown[]) => unknown,
    matrix: shims.matrix as (data: unknown, storage?: 'dense' | 'sparse') => unknown,
    complex: shims.complex as (re: number, im: number) => unknown,
    isMatrix: shims.isMatrix as (x: unknown) => boolean,
  });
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
  const compatUnaryPlus = withInvalidNumericStringGuard(
    withConvertedScalars(
      convertForeignScalar,
      mathFunctions.factory_unaryPlus as (...args: unknown[]) => unknown
    )
  );

  // The overlay decision diffs every config key. Each wrapped call used to repeat that
  // diff (a Set per call, #889); it now recomputes only after config() changes the config.
  let configGeneration = 0;
  let decidedGeneration = -1;
  let overlayNeeded = createdWithCustomConfig;
  const fullBundle =
    canonical ||
    Object.entries(all).every(([name, factory]) => Reflect.get(factories, name) === factory);
  // Always give a full-bundle `create(all)` its own Unit class. Patching
  // `typeConverters` on `instanceSymbols.Unit` would mutate the shared native
  // constructor that functions/core use (#1551).
  const rawLocalUnits = fullBundle
    ? mathFunctions.factory_compatBridge.createCompatUnitSources(currentConfig)
    : undefined;
  const localUnits = rawLocalUnits
    ? wrapCompatUnitSources(rawLocalUnits, () => currentConfig.number)
    : undefined;
  const instanceConfig = mathFunctions.factory_compatBridge.configFactory(
    currentConfig as RuntimeConfig,
    (event, current, previous, changes) => {
      configGeneration += 1;
      localUnits?.update(current, previous);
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

  const instanceBigNumberClass = createInstanceBigNumberClass(() => currentConfig, usesOverlay);
  const compatBignumberBackend = (value: unknown): unknown =>
    (
      mathFunctions.factory_compatBridge.compatFactoryExports().createBignumber({
        typed: mathFunctions.factory_compatBridge.createCompatTyped(),
        BigNumber: instanceBigNumberClass,
      }) as (v: unknown) => unknown
    )(value);
  const scopedBignumber = createCompatBignumberShim(
    instanceBigNumberClass,
    (value) => {
      const run = () => compatDecimalResult(compatBignumberBackend(value), instanceBigNumberClass);
      return usesOverlay() ? mathFunctions.runWithConfig(currentConfig, run) : run();
    },
    tooManyArgumentsError
  );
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

  function createSibling(
    input?: CompatInstanceCreateInput,
    options?: Partial<MathJSConfig>
  ): MathInstance {
    if (input === undefined) {
      return options === undefined ? create(factories) : create(factories, options);
    }
    if (options !== undefined) {
      const flatValues = Object.values(deepFlatten(input as Record<string, unknown>));
      const factoryBundle =
        flatValues.length > 0 && flatValues.every((value) => isCompatFactory(value));
      if (factoryBundle) {
        return create(input as CompatFactoryInput, options);
      }
      const child = create(factories, options);
      (child.import as (bindings: unknown) => void)(input);
      return child;
    }
    if (Array.isArray(input)) {
      return create(input as CompatFactoryInput, {});
    }
    return create(factories, input as Partial<MathJSConfig>);
  }

  // Mixed namespaces may extend a spread of all with ordinary functions or values.
  const originalSurface: Record<string, unknown> = fullBundle
    ? {
        ...mathFunctions,
        ...instanceSymbols,
        ...Object.fromEntries(
          canonical ? [] : Object.entries(factories).filter(([key]) => !Object.hasOwn(all, key))
        ),
      }
    : surfaceOf(factories);
  const scopeInstanceConfig = (fn: (...args: unknown[]) => unknown) =>
    withCompatInstanceConfig(
      fn,
      () => currentConfig as Parameters<typeof mathFunctions.runWithConfig>[0],
      usesOverlay
    );
  const unitRelational = createCompatRelationalOps(convertForeignScalar, {
    DenseMatrix: compatMatrixConstructors.DenseMatrix,
    SparseMatrix: compatMatrixConstructors.SparseMatrix,
  });
  const compareForNatural = keepSurface(
    factory_compare as (...args: unknown[]) => unknown,
    (x: unknown, y: unknown): unknown => {
      if (typeof x === 'bigint' && typeof y === 'bigint') {
        return x < y ? -1 : x > y ? 1 : 0;
      }
      return (factory_compare as (a: unknown, b: unknown) => unknown)(x, y);
    }
  );
  const compatCompareForNatural = createCompatCompare(compareForNatural, convertForeignScalar) as (
    ...args: unknown[]
  ) => unknown;
  const compatCompareRelational = withCompareInstanceBigNumberResult(
    createCompatCompare(unitRelational.compare, convertForeignScalar) as (
      ...args: unknown[]
    ) => unknown,
    instanceBigNumberClass
  );
  const compatQuantileSeq = createCompatMathjsQuantileSeq(compatStatisticsFactories.quantileSeq, {
    partitionSelect: mathFunctions.partitionSelect as (arr: unknown[], k: number) => unknown,
    compare: (a: unknown, b: unknown) => {
      const sign = factory_compare as (x: unknown, y: unknown) => unknown;
      const out = sign(a, b);
      if (typeof out === 'number') return out;
      if (
        typeof out === 'object' &&
        out !== null &&
        typeof (out as { valueOf?: () => number }).valueOf === 'function'
      ) {
        return (out as { valueOf: () => number }).valueOf();
      }
      return Number(out);
    },
    add: mathFunctions.add as (...args: unknown[]) => unknown,
    subtract: mathFunctions.subtract as (a: unknown, b: unknown) => unknown,
    multiply: mathFunctions.multiply as (...args: unknown[]) => unknown,
    smaller: mathFunctions.smaller as (a: unknown, b: unknown) => boolean,
    smallerEq: mathFunctions.smallerEq as (a: unknown, b: unknown) => boolean,
    larger: mathFunctions.larger as (a: unknown, b: unknown) => boolean,
    isInteger: mathFunctions.isInteger as (x: unknown) => boolean,
    mapSlices: mathFunctions.mapSlices as (
      data: unknown,
      dim: number,
      fn: (slice: unknown) => unknown
    ) => unknown,
    bignumber: scopedBignumber,
  });
  const compatCorr = createCompatMathjsCorr({
    matrix: shims.matrix as (data: unknown) => unknown,
    add: mathFunctions.add as (...args: unknown[]) => unknown,
    subtract: mathFunctions.subtract as (a: unknown, b: unknown) => unknown,
    multiply: mathFunctions.multiply as (...args: unknown[]) => unknown,
    divide: mathFunctions.divide as (a: unknown, b: unknown) => unknown,
    pow: mathFunctions.pow as (a: unknown, b: unknown) => unknown,
    sqrt: mathFunctions.sqrt as (x: unknown) => unknown,
    sum: compatStatisticsFactories.sum,
  });

  const flat: Record<string, unknown> = {
    // Full @danielsimonjr/mathts-functions namespace — det, integrate, eigs,
    // simplify, and the rest. The compat-specific shims below overlay it.
    ...originalSurface,
    create: createSibling,

    // G04 / #1788: activated relational factories (relTol, null, units).
    equal: withRelationalBinaryArity(
      'equal',
      scopeInstanceConfig(
        withConvertedRelationalScalars(
          convertForeignScalar,
          wrapEqualForMathjsFraction(unitRelational.equal as TypedFunction) as (
            ...args: unknown[]
          ) => unknown
        )
      )
    ),
    unequal: withRelationalBinaryArity(
      'unequal',
      scopeInstanceConfig(
        withConvertedRelationalScalars(
          convertForeignScalar,
          wrapUnequalForMathjsFraction(unitRelational.unequal as TypedFunction) as (
            ...args: unknown[]
          ) => unknown
        )
      )
    ),
    equalScalar: scopeInstanceConfig(
      withConvertedRelationalScalars(
        convertForeignScalar,
        wrapEqualForMathjsFraction(unitRelational.equalScalar as TypedFunction) as (
          ...args: unknown[]
        ) => unknown
      )
    ),
    deepEqual: withRelationalBinaryArity(
      'deepEqual',
      scopeInstanceConfig(unitRelational.deepEqual)
    ),
    compare: withRelationalBinaryArity('compare', scopeInstanceConfig(compatCompareRelational)),
    compareNatural: withRelationalBinaryArity(
      'compareNatural',
      scopeInstanceConfig(
        withCompareNaturalBigintParity(createCompatCompareNatural(compatCompareForNatural))
      )
    ),
    larger: withRelationalBinaryArity('larger', scopeInstanceConfig(unitRelational.larger)),
    smaller: withRelationalBinaryArity('smaller', scopeInstanceConfig(unitRelational.smaller)),
    largerEq: withRelationalBinaryArity(
      'largerEq',
      scopeInstanceConfig(
        withFractionScalarOrdering('largerEq', compatCompareForNatural, unitRelational.largerEq)
      )
    ),
    smallerEq: withRelationalBinaryArity(
      'smallerEq',
      scopeInstanceConfig(
        withFractionScalarOrdering('smallerEq', compatCompareForNatural, unitRelational.smallerEq)
      )
    ),

    // Per-instance config — does not mutate the functions singleton; wrapped
    // methods run under runWithConfig(currentConfig, …).
    config: instanceConfig,

    // Type creation
    complex: shims.complex,
    fraction: shims.fraction,
    typeOf: ((value: unknown) =>
      shims.isFraction(value)
        ? 'Fraction'
        : (mathFunctions.typeOf as (v: unknown) => string)(value)) as typeof mathFunctions.typeOf,
    bignumber: scopedBignumber,
    matrix: shims.matrix,
    sparse: shims.sparse,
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

    // Arithmetic
    add: bindBinaryNumericShim(shims.add, 0, instanceBigNumberClass),
    subtract: bindBinaryNumericShim(shims.subtract, 1, instanceBigNumberClass),
    multiply: bindBinaryNumericShim(shims.multiply, 2, instanceBigNumberClass),
    divide: bindShim(shims.divide, instanceBigNumberClass, { promoteTrailingBoolean: true }),
    dotMultiply: bindShim(shims.dotMultiply, instanceBigNumberClass),
    multiplyScalar: bindShim(
      wrapMultiplyScalarForMathjsFraction(mathFunctions.multiplyScalar as unknown as TypedFunction),
      instanceBigNumberClass
    ),
    pow: bindShim(
      createCompatPow(() => Boolean(currentConfig.predictable)),
      instanceBigNumberClass
    ),
    zpk2tf: bindShim(compatZpk2tf, instanceBigNumberClass),
    freqz: bindShim(compatFreqz, instanceBigNumberClass),
    isPositive: bindShim(shims.isPositive, instanceBigNumberClass),
    isNegative: bindShim(shims.isNegative, instanceBigNumberClass),
    isInteger: bindShim(shims.isInteger, instanceBigNumberClass),
    isPrime: bindShim(shims.isPrime, instanceBigNumberClass),
    isZero: bindShim(shims.isZero, instanceBigNumberClass),
    fix: withConvertedScalars(convertForeignScalar, shims.fix as (...args: unknown[]) => unknown),
    sqrt: withFractionRejection(shims.sqrt),
    abs: shims.abs,
    // #1587: a Fraction argument throws the mathjs conversion error.
    exp: withMatrixMapHintOnUnary('exp', withFractionRejection(shims.exp)),
    log: withFractionRejection(shims.log),
    log10: withCoercedNumberConfigScalar(withFractionRejection(mathFunctions.log10), currentConfig),
    log2: withCoercedNumberConfigScalar(
      withCompatLog2BigNumberExact(withFractionRejection(mathFunctions.log2)),
      currentConfig
    ),

    // Trigonometry — #1587: a Fraction argument throws the mathjs conversion error.
    sin: withFractionRejection(shims.sin),
    cos: withFractionRejection(shims.cos),
    tan: withFractionRejection(shims.tan),
    asin: withFractionRejection(shims.asin),
    acos: withFractionRejection(shims.acos),
    atan: withFractionRejection(shims.atan),
    atan2: withFractionRejection((...args: unknown[]) => {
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
    }),

    // Statistics
    ...((): Record<string, unknown> => {
      const compatVariadicMaxScalar = createCompatMixedTypeReducer(
        (a, b) => compareMixedTypes(a, b) > 0,
        true
      );
      const compatVariadicMinScalar = createCompatMixedTypeReducer(
        (a, b) => compareMixedTypes(a, b) < 0,
        false
      );
      const compatMedianCore = createCompatMathjsMedian({
        add: bindBinaryNumericShim(shims.add, 0, instanceBigNumberClass),
        divide: bindShim(shims.divide, instanceBigNumberClass, { promoteTrailingBoolean: true }),
        multiply: bindBinaryNumericShim(shims.multiply, 2, instanceBigNumberClass),
        compare: factory_compare as (a: unknown, b: unknown) => unknown,
        partitionSelect: mathFunctions.partitionSelect as (arr: unknown[], k: number) => unknown,
        unaryPlus: mathFunctions.unaryPlus as (x: unknown) => unknown,
      });
      return {
        sum: scopeInstanceConfig(
          withCompatComplexResult(
            withSumEmptyArrayZero(
              createCompatSum(
                createCompatEmptySum(
                  withReductionDim0ScalarReturn(
                    withStatisticsMultiCollectionGuard(
                      withBigIntStatisticsStrings(
                        withInvalidNumericStringGuard(
                          withSingleNumericStringGuard(
                            withRawSingleValue(compatStatisticsFactories.sum)
                          )
                        ),
                        () => currentConfig.number ?? 'number'
                      )
                    )
                  ),
                  () => currentConfig.number ?? 'number',
                  instanceBigNumberClass
                )
              ),
              () => currentConfig.number ?? 'number',
              instanceBigNumberClass
            )
          )
        ),
        mean: scopeInstanceConfig(
          withCompatComplexResult(withMeanMathjsParity(compatStatisticsFactories.mean))
        ),
        median: scopeInstanceConfig(
          withMedianBigintReturn(
            withMedianMathjsFractionReturn(withMedianMathjsParity(compatMedianCore)),
            () => currentConfig.number ?? 'number'
          )
        ),
        corr: compatCorr,
        cumsum: scopeInstanceConfig(
          withCompatComplexResult(
            withCumsumMathjsParity(
              withCumsumUnaryPlusConversion(
                compatStatisticsFactories.cumsum,
                mathFunctions.unaryPlus as (x: unknown) => unknown
              )
            )
          )
        ),
        prod: scopeInstanceConfig(
          withCompatComplexResult(
            withInvalidNumericStringGuard(
              withProdDimUnsupported(mathFunctions.prod as (...args: unknown[]) => unknown)
            )
          )
        ),
        mode: scopeInstanceConfig(
          withModeEmptyGuard(mathFunctions.mode as (...args: unknown[]) => unknown)
        ),
        quantileSeq: scopeInstanceConfig(compatQuantileSeq),
        std: scopeInstanceConfig(compatStd),
        variance: scopeInstanceConfig(compatVariance),
        min: withMixedTypeVariadicMaxMin(
          withReductionDim0ScalarReturn(
            withStatisticsMultiCollectionGuard(
              withStatisticsEmptyCollectionThrow(
                'min',
                withBigIntStatisticsStrings(
                  withComplexOrderingGuard(
                    'min',
                    withRawSingleValue((...args: unknown[]) => {
                      const mapped =
                        currentConfig.number === 'BigNumber'
                          ? args.map((arg) =>
                              typeof arg === 'string' &&
                              arg.trim() !== '' &&
                              !Number.isNaN(Number(arg))
                                ? new instanceBigNumberClass(arg)
                                : arg
                            )
                          : args;
                      return wrapUnitExtrema(
                        compatStatisticsFactories.min,
                        factoryMinUnits
                      )(...mapped);
                    }, g02IsComplexLike)
                  ),
                  () => currentConfig.number ?? 'number',
                  createCompatBigintStatisticsReducer(false, () => currentConfig.number ?? 'number')
                )
              )
            )
          ),
          compatVariadicMinScalar
        ),
        max: withMixedTypeVariadicMaxMin(
          withReductionDim0ScalarReturn(
            withStatisticsMultiCollectionGuard(
              withStatisticsEmptyCollectionThrow(
                'max',
                withBigIntStatisticsStrings(
                  withComplexOrderingGuard(
                    'max',
                    withRawSingleValue((...args: unknown[]) => {
                      const mapped =
                        currentConfig.number === 'BigNumber'
                          ? args.map((arg) =>
                              typeof arg === 'string' &&
                              arg.trim() !== '' &&
                              !Number.isNaN(Number(arg))
                                ? new instanceBigNumberClass(arg)
                                : arg
                            )
                          : args;
                      return wrapUnitExtrema(
                        compatStatisticsFactories.max,
                        factoryMaxUnits
                      )(...mapped);
                    }, g02IsComplexLike)
                  ),
                  () => currentConfig.number ?? 'number',
                  createCompatBigintStatisticsReducer(true, () => currentConfig.number ?? 'number')
                )
              )
            )
          ),
          compatVariadicMaxScalar
        ),
      };
    })(),
    sign: (...args: unknown[]) => {
      if (
        args.length === 1 &&
        typeof args[0] === 'object' &&
        args[0] !== null &&
        (args[0] as { isUnit?: boolean }).isUnit === true
      ) {
        const unit = args[0] as { value: unknown; units?: { unit?: { offset?: number } }[] };
        if (
          unit.value !== null &&
          unit.value !== undefined &&
          typeof unit.value === 'object' &&
          (unit.value as { isComplex?: boolean }).isComplex === true
        ) {
          return toCompatComplex((mathFunctions.sign as (x: unknown) => unknown)(unit.value));
        }
        if (isMathjsFraction(unit.value)) {
          return new mathjsFractionClass(unit.value.n === 0n ? 0 : Number(unit.value.s));
        }
      }
      return compatDecimalResult(
        wrapUnitExtrema(
          mathFunctions.sign as (...args: unknown[]) => unknown,
          factorySignUnits
        )(...args),
        instanceBigNumberClass
      );
    },

    // Number theory
    gcd: shims.gcd,
    lcm: shims.lcm,

    // Rounding — #1550: mathjs-shaped factories; foreign oracle scalars convert first.
    round: withRoundDigitsGuard(withConvertedScalars(convertForeignScalar, shims.round)),
    floor: withConvertedScalars(convertForeignScalar, shims.floor),
    ceil: withConvertedScalars(convertForeignScalar, shims.ceil),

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

    // #1561 — mathjs 15.3.0 eigs (precision, vector scale, value order); native solver stays in functions.
    eigs: compatMathjsEigs,

    // #1553 / #1584 — mathjs 15.3.0 schur/sylvester/lyap/solveODE; the native
    // Francis-QR schur and scipy-style solveODE stay in matrix/functions.
    schur: bindShim(compatMathjsSchur),
    sylvester: bindShim(compatMathjsSylvester),
    lyap: bindShim(compatMathjsLyap),
    solveODE: bindShim(compatMathjsSolveODE),

    // Placeholder; rebound below once `instance` exists so chain methods can
    // resolve against the full surfaced namespace.
    chain: (() => {
      throw new Error('chain not initialized');
    }) as MathInstance['chain'],
  };

  // Layout (#1200): the mathjs-parity names are own keys of the instance; every other
  // name is on a prototype level below it (see instance-layout.ts). Both stay in V8
  // fast mode, so `math.x` is not a dictionary lookup.
  const parityNames = new Set(MATHJS_PARITY_NAMES);
  // Internal names of the functions namespace (#1216) are not surfaced: not own, not
  // inherited. A value that the caller supplies under such a name stays (#1250).
  const functionsNamespace = mathFunctions as unknown as Record<string, unknown>;
  const wrapBnTrig = createCompatBigNumberTrigWrap(
    () => currentConfig,
    () => instanceBigNumberClass
  );
  const g08Overrides = applyG08CompatOverrides({
    factory_asinh: mathFunctions.factory_asinh,
    factory_acosh: mathFunctions.factory_acosh,
    factory_atanh: mathFunctions.factory_atanh,
    acoth: mathFunctions.acoth,
    acsch: mathFunctions.acsch,
    asech: mathFunctions.asech,
    factory_acsc: mathFunctions.factory_acsc,
    factory_asec: mathFunctions.factory_asec,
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
  const compatDefaultOverrides = {
    // #1587: a Fraction argument throws the mathjs conversion error, on top of
    // the G08 complex.js adapters (inverse hyperbolics) and the factories.
    acosh: withFractionRejection(
      wrapBnTrig(g08Overrides.acosh, compatDecimalTrigAcosh, { extendedPrecision: true })
    ),
    acot: withFractionRejection(
      wrapBnTrig(mathFunctions.factory_acot, compatDecimalTrigAcot, { extendedPrecision: true })
    ),
    acoth: withFractionRejection(
      wrapBnTrig(g08Overrides.acoth, compatDecimalTrigAcoth, { extendedPrecision: true })
    ),
    acsc: withFractionRejection(
      wrapBnTrig(g08Overrides.acsc, compatDecimalTrigAcsc, { extendedPrecision: true })
    ),
    asin: withFractionRejection(
      wrapBnTrig(shims.asin as (...args: unknown[]) => unknown, compatDecimalTrigAsin, {
        extendedPrecision: true,
      })
    ),
    acsch: withFractionRejection(
      wrapBnTrig(g08Overrides.acsch, compatDecimalTrigAcsch, { extendedPrecision: true })
    ),
    asec: withFractionRejection(g08Overrides.asec),
    asech: withFractionRejection(g08Overrides.asech),
    asinh: withFractionRejection(
      wrapBnTrig(g08Overrides.asinh, compatDecimalTrigAsinh, { extendedPrecision: true })
    ),
    atanh: withFractionRejection(g08Overrides.atanh),
    cbrt: withFractionRejection(mathFunctions.factory_cbrt),
    cosh: withFractionRejection(
      wrapBnTrig(mathFunctions.factory_cosh, compatDecimalTrigCosh, { extendedPrecision: true })
    ),
    cot: withFractionRejection(
      wrapBnTrig(mathFunctions.factory_cot, compatDecimalTrigCot, { extendedPrecision: true })
    ),
    coth: withFractionRejection(
      wrapBnTrig(mathFunctions.coth as (...args: unknown[]) => unknown, compatDecimalTrigCoth, {
        extendedPrecision: true,
      })
    ),
    csc: withFractionRejection(wrapBnTrig(mathFunctions.factory_csc, compatDecimalTrigCsc)),
    bernoulli: compatBernoulli,
    cube: mathFunctions.factory_cube,
    expm1: withMatrixMapHintOnUnary('expm1', withFractionRejection(mathFunctions.factory_expm1)),
    erf: compatErf,
    gamma: withMatrixMapHintOnUnary('gamma', withFractionRejection(compatGamma)),
    sec: withFractionRejection(wrapBnTrig(mathFunctions.factory_sec, compatDecimalTrigSec)),
    sin: withFractionRejection(
      wrapBnTrig(mathFunctions.factory_sin, compatDecimalTrigSin, {
        extendedPrecision: true,
      })
    ),
    cos: withFractionRejection(
      wrapBnTrig(mathFunctions.factory_cos, compatDecimalTrigCos, {
        extendedPrecision: true,
      })
    ),
    sinh: withFractionRejection(
      wrapBnTrig(mathFunctions.factory_sinh, compatDecimalTrigSinh, { extendedPrecision: true })
    ),
    square: mathFunctions.factory_square,
    tanh: withFractionRejection(mathFunctions.factory_tanh),
    // #1587: the remaining trigonometry surface rejects a Fraction argument as
    // mathjs does; acoth/asech/acsch keep their G08 adapters above.
    csch: withFractionRejection(wrapBnTrig(mathFunctions.csch, compatDecimalTrigCsch)),
    sech: withFractionRejection(wrapBnTrig(mathFunctions.sech, compatDecimalTrigSech)),
    // #1550: the mathjs-shaped factories keep a Unit operand and broadcast nthRoot.
    unaryMinus: mathFunctions.factory_unaryMinus,
    unaryPlus: compatUnaryPlus,
    nthRoot: mathFunctions.factory_nthRoot,
    nthRoots: keepSurface(mathFunctions.nthRoots, (...args: unknown[]) =>
      toCompatComplex((mathFunctions.nthRoots as (...a: unknown[]) => unknown)(...args))
    ),
    // #1587: count of a boolean is the string length; size/inv take one argument.
    count: withCountBoolean(mathFunctions.count),
    size: withFixedArity('size', 1, mathFunctions.size),
    inv: withFixedArity('inv', 1, mathFunctions.inv),
    // #1583 / #1588: the mathjs-shaped mad and the Matrix-returning expm.
    mad: withMadInvalidTypeGuard(compatMad),
    expm: compatExpm,
    pinv: compatPinv,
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
      return Object.assign(formatFn, namedFormat);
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
    compareText: withRelationalBinaryArity(
      'compareText',
      withCompareTextInvalidMix(namedCompareText as (...args: unknown[]) => unknown)
    ),
    equalText: withRelationalBinaryArity(
      'equalText',
      withEqualTextInvalidMix(
        withEqualTextBigNumberRejection(namedEqualText as (...args: unknown[]) => unknown)
      )
    ),
    toBest: namedToBest,
    to: compatTo,
    unit: localUnits?.unit ?? namedUnit,
    createUnit: localUnits?.createUnit ?? namedCreateUnit,
    combinations: namedCombinations,
    combinationsWithRep: namedCombinationsWithRep,
    xgcd: namedXgcd,
    mod: (...args: unknown[]) =>
      compatDecimalResult(
        (mathFunctions.factory_mod as (...a: unknown[]) => unknown)(...args),
        instanceBigNumberClass
      ),
    permutations: namedPermutations,
    lgamma: namedLgamma,
    hypot: mathFunctions.factory_hypot,
    bitAnd: withFixedArity(
      'bitAnd',
      2,
      withCompatBitwiseInfiniteBigNumberBinary(mathFunctions.bitAnd, 'and')
    ),
    bitOr: withFixedArity(
      'bitOr',
      2,
      withCompatBitwiseInfiniteBigNumberBinary(mathFunctions.bitOr, 'or')
    ),
    bitXor: withFixedArity(
      'bitXor',
      2,
      withCompatBitwiseInfiniteBigNumberBinary(mathFunctions.bitXor, 'xor')
    ),
    leftShift: withFixedArity(
      'leftShift',
      2,
      withCompatBitShiftBigNumberParity(
        mathFunctions.leftShift as (a: unknown, b: unknown) => unknown
      )
    ),
    rightArithShift: withFixedArity(
      'rightArithShift',
      2,
      withCompatBitShiftBigNumberParity(
        mathFunctions.rightArithShift as (a: unknown, b: unknown) => unknown
      )
    ),
    rightLogShift: withFixedArity('rightLogShift', 2, mathFunctions.rightLogShift),
    bitNot: withFixedArity(
      'bitNot',
      1,
      withBitNotIntegerMessage(
        withCompatBitNotInfiniteBigNumber(mathFunctions.bitNot as (...args: unknown[]) => unknown)
      )
    ),
    norm: withMathjsNormMatrixRules(mathFunctions.norm as (...args: unknown[]) => unknown),
    typeOf: withFixedArity('typeOf', 1, mathFunctions.typeOf),
    number: keepSurface(mathFunctions.number, (...args: unknown[]) => {
      if (args.length === 0) return 0;
      if (args.length === 1) return mathFunctions.number(args[0]);
      if (isUnit(args[0])) {
        if (args.length > 2) throw tooManyArgumentsError('number', 2, args.length);
        const unitArg = args[0] as { toNumeric(u?: unknown): unknown };
        if (typeof args[1] === 'string' || isUnit(args[1])) {
          return Number(unitArg.toNumeric(args[1]));
        }
        return (mathFunctions.number as (...a: unknown[]) => unknown)(...args);
      }
      throw tooManyArgumentsError('number', 1, args.length);
    }),
    numeric: createCompatNumeric(mathFunctions.numeric as (...args: unknown[]) => unknown),
    boolean: withMaxArity('boolean', 1, (...args: unknown[]) => {
      if (args.length === 0) return false;
      if (args.length === 1 && isComplex(args[0])) {
        throw new TypeError(
          'Unexpected type of argument in function boolean ' +
            '(expected: number or BigNumber or string or Array or Matrix or boolean or null or bigint or Fraction, ' +
            'actual: Complex, index: 0)'
        );
      }
      if (args.length === 1 && isUnit(args[0])) {
        throw new TypeError(
          'Unexpected type of argument in function boolean (expected: number or BigNumber or string or Array or Matrix or boolean or null or bigint or Fraction, actual: Unit, index: 0)'
        );
      }
      return mathFunctions.boolean(...args);
    }),
    bigint: withMaxArity('bigint', 1, (...args: unknown[]) => {
      if (args.length === 0) return 0n;
      if (args.length === 1 && isComplex(args[0])) {
        throw new TypeError(
          'Unexpected type of argument in function bigint (expected: number or BigNumber or bigint or Fraction or string or Array or Matrix or boolean or null, actual: Complex, index: 0)'
        );
      }
      return (mathFunctions.bigint as (...a: unknown[]) => unknown)(...args);
    }),
    ...g18Surface,
    range: g18Range,
    nullish: g07Logical.nullish,
    not: g07Logical.not,
    and: g07Logical.and,
    or: g07Logical.or,
    xor: g07Logical.xor,
    diag: createCompatDiag(
      mathFunctions.diag as (...args: unknown[]) => unknown,
      instanceBigNumberClass
    ),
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
    matrixFromRows: createCompatMatrixFromRows(
      mathFunctions.matrixFromRows as (...args: unknown[]) => unknown,
      shims.matrix as (...args: unknown[]) => unknown,
      compatMatrixConstructors
    ),
    matrixFromColumns: createCompatMatrixFromRows(
      mathFunctions.matrixFromColumns as (...args: unknown[]) => unknown,
      shims.matrix as (...args: unknown[]) => unknown,
      compatMatrixConstructors
    ),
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
    concat: createCompatConcat(mathFunctions.concat as (...args: unknown[]) => unknown),
    resize: (...args: unknown[]) => {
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
    createCompatDiag(mathFunctions.diag as (...args: unknown[]) => unknown, instanceBigNumberClass),
    currentConfig,
    usesOverlay
  );
  if (localUnits) flat.Unit = localUnits.Unit;
  // #1799: the functions that can reach a native ParseError, NumericError or
  // DomainError throw the mathjs error instead.
  const errorBoundaryNames = applyMathjsErrorBoundaries(flat);
  const flatKeys = Object.keys(flat).filter(
    (key) => !(INTERNAL_NAMES.has(key) && Object.is(flat[key], functionsNamespace[key]))
  );
  const inheritedKeys = flatKeys.filter((key) => !parityNames.has(key));
  const { levels, perLevel } = createPrototypeLevels(inheritedKeys.length);
  const instance = Object.create(levels[0] ?? Object.prototype) as Record<string, unknown>;
  const constantReaders = compatConstantReaders(
    flat,
    currentConfig,
    (localUnits?.Unit ?? instanceSymbols.Unit) as typeof instanceSymbols.Unit,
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
  if (originalSurface.add === mathFunctions.add) expressionConstants.add = () => instance.add;
  if (originalSurface.multiply === mathFunctions.multiply) {
    expressionConstants.multiply = () => instance.multiply;
  }
  if (originalSurface.fraction === mathFunctions.fraction) {
    expressionConstants.fraction = () => instance.fraction;
  }
  if (originalSurface.pow === mathFunctions.pow) expressionConstants.pow = () => instance.pow;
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
    'sqrt',
    'exp',
    'log',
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

  /** The config-scoped wrapper of a surfaced function, built on first read. */
  const buildWrapper = (key: string, raw: (...args: unknown[]) => unknown): unknown =>
    Object.prototype.hasOwnProperty.call(UNARY_NUMBER_FAST_PATH, key)
      ? withNumberFront(
          raw,
          UNARY_NUMBER_FAST_PATH[key as keyof typeof UNARY_NUMBER_FAST_PATH],
          wrapWithInstanceConfig(raw, currentConfig, usesOverlay, instanceBigNumberClass)
        )
      : wrapWithInstanceConfig(raw, currentConfig, usesOverlay, instanceBigNumberClass);
  const isLazy = (key: string, value: unknown): value is (...args: unknown[]) => unknown =>
    typeof value === 'function' &&
    key !== 'config' &&
    key !== 'create' &&
    key !== 'chain' &&
    key !== 'format' &&
    !HOT_SCALAR_SHIM_KEYS.has(key);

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
  if (localUnits) {
    // complex.js division keeps a complex magnitude to the last digit (#1784).
    const unitDivideScalar = withMathjsComplexBinary(
      (a, b) => (instance.divideScalar as (x: unknown, y: unknown) => unknown)(a, b),
      'div'
    );
    patchCompatUnitDenormalize(localUnits.Unit, {
      divideScalar: unitDivideScalar,
      multiplyScalar: (a, b) =>
        (instance.multiplyScalar as (x: unknown, y: unknown) => unknown)(a, b),
      pow: (base, exponent) =>
        (instance.pow as (x: unknown, y: unknown) => unknown)(base, exponent),
    });
  }

  instance.BigNumber = instanceBigNumberClass;
  instance.Matrix = compatMatrixConstructors.Matrix;
  instance.DenseMatrix = compatMatrixConstructors.DenseMatrix;
  instance.SparseMatrix = compatMatrixConstructors.SparseMatrix;
  instance.ImmutableDenseMatrix = compatMatrixConstructors.ImmutableDenseMatrix;
  instance.FibonacciHeap = compatMatrixConstructors.FibonacciHeap;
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
  namedXgcd as xgcd,
  namedLgamma as lgamma,
  namedRange as range,
  namedSymbolicEqual as symbolicEqual,
  namedZeta as zeta,
};

export {
  equal,
  unequal,
  equalScalar,
  deepEqual,
  compare,
  larger,
  smaller,
  largerEq,
  smallerEq,
} from './named-instance-exports.js';

export { docs };

export { typed };

export { Parser } from './named-instance-exports.js';

export { compatReplacer as replacer, compatReviver as reviver } from './serialization.js';
export { compatMathjsEigs as eigs };
export {
  compatMathjsLyap as lyap,
  compatMathjsSchur as schur,
  compatMathjsSolveODE as solveODE,
  compatMathjsSylvester as sylvester,
};

export * from './named-symbols.js';
export * from './native-factory-exports.js';
export * from './constant-factory-exports.js';
export * from './named-physical-constants.generated.js';

// Mathematical functions shared with the functions package: one name per line, in
// sorted order, in function-reexports.ts so parallel additions don't conflict.
export * from './function-reexports.js';

// #1799: the named functions that can reach a native ParseError, NumericError
// or DomainError, wrapped so that they throw the mathjs error.
export * from './error-boundary-exports.js';

// G02 (#1550, #1583, #1588): the named mathjs-shaped adapters shadow the native
// re-exports above (an explicit export wins over a star export).
export { compatExpm as expm, compatMad as mad, compatArgDefault as arg };

// These four names are also star-exported by ./shims.js (the G03 sign-predicate
// wrappers). The explicit re-export keeps the functions implementation winning,
// exactly as the previous explicit block in this file did.
export { fix, isInteger, isNegative, isPositive, isPrime, isZero } from './shims.js';

type UnitMagnitude = number | ConfiguredBigNumber | MathjsFraction;

/** Construct or clone a unit using the MathJS scalar signatures. */
const namedCreateUnit: typeof mathFunctions.createUnit =
  mathFunctions.factory_compatBridge.createUnit;
const namedUnit = mathFunctions.factory_compatBridge.unit as {
  (value: string | UnitMagnitude | UnitInstance): UnitInstance;
  (value: UnitMagnitude | Complex, unit: string | UnitInstance): UnitInstance;
} & typeof mathFunctions.unit;
export { namedUnit as unit, namedCreateUnit as createUnit };

// Re-export all shims for direct import
export * from './shims.js';

export { BigNumber } from './bignumber.js';

// Re-export core types
export {
  isBigNumber,
  isComplex,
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

// Re-export matrix types
export { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';

// Re-export parallel utilities
export { computePool } from '@danielsimonjr/mathts-parallel';

/** Default mathjs instance (`defaultInstance.js` redirect in the unit-test harness). */
const defaultMathInstance = create(all);
setCompatSparseBignumberFactory(defaultMathInstance.bignumber as (value: unknown) => unknown);
export default defaultMathInstance;
