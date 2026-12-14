import type { CompatMean, CompatMedian, CompatMode } from '../types/compat-statistics-types.js';
import {
  compatMatrixKind,
  COMPAT_MATRIX_WRAPPER,
  ownCompatMatrixResult,
  withMatrixOwnership,
} from '../matrix/compat-matrix-ownership.js';
import { createCompatGamma } from '../statistics/gamma.js';
import { NEW_OPERATOR_MESSAGE } from './constructors-without-new.js';
import type {
  CompatDerivative,
  CompatNodeClone,
  CompatParse,
  CompatResolve,
} from '../types/expression-types.js';
import { withMatrixConstructorSignatures } from '../matrix/compat-matrix-factory.js';
import { withShapeBigintDimensions, type ShapeRegistry } from '../matrix/compat-shape-bigint.js';
import {
  namedHasNumericValue,
  namedIsBounded,
  namedIsFinite,
  namedIsNumeric,
} from '../dispatch/compat-numeric-predicates.js';
import {
  defineLazyTypedSurface,
  setFunctionMetadata,
  copyDispatchProperties,
  copyFunctionSurface,
} from '../function-metadata.js';
import { deferSetFunction, isLazySetOperation } from '../parity/mathjs-parity-set.js';
import type { CompatUnitFunction } from '../types/compat-unit-function-type.js';
import { createSelectedCompatInstance } from './selected-compat-instance.js';
import type {
  CompatVectorMap,
  CompatVectorFilter,
  CompatVectorForEach,
} from '../types/compat-vector-callback-types.js';
import type { CompatConcat } from '../types/compat-concat-types.js';
import { createConcatForShim } from '../dispatch/compat-concat-typed.js';
import { compatTo } from '../units/compat-unit-conversion.js';
import {
  namedCompatMatrixFromColumns,
  namedCompatMatrixFromRows,
} from '../matrix/named-matrix-builders.js';
import { createFreshCompatMatrixClass } from '../matrix/compat-matrix-model.js';
import {
  compatMatrixConstructors,
  createCompatCollectionSymbols,
  instanceSymbols,
} from './instance-symbols.js';
import { compatPartitionSelect } from '../matrix/compat-partition-select.js';
import { compatFlatten } from '../matrix/compat-flatten.js';
import { readCompatibilityDefaults } from '../types/compat-default-config.js';
import {
  bindDefaultBigNumberConfig,
  createInstanceBigNumberSource,
  defaultInstanceConfig,
} from '../bignumber/compat-instance-bignumber-source.js';
import * as allFactories from '../factories/all-factories.js';
import { isBigNumberLike } from '../bignumber/foreign-decimal.js';
import { createTyped as createRelationalTyped } from '../linear-algebra/typed.js';
import {
  toMathjsTypedError,
  type TypedErrorBoundaryOptions,
} from '../errors/mathjs-typed-errors.js';
import {
  MATHJS_DISPATCH_NAMES,
  createMathjsDispatchBundle,
  createMathjsDispatchFunction,
} from '../dispatch/mathjs-dispatch-bundle.js';
import type * as Arithmetic from '../types/compat-arithmetic-types.js';
import type { PublicSin } from '@danielsimonjr/mathts-functions';
import {
  BigNumber as CompatBigNumberCtor,
  compatDecimalResult,
  compatDecimalText,
  keepsUnaryBigNumberOwner,
  promoteBooleanScalarsForBigNumber,
  type CompatDecimalBigNumberCtor,
} from '../bignumber/bignumber.js';
import {
  instanceConfigScope,
  isValidInstancePrecision,
  createCompatDiag,
  normalizeCompatRangeResult,
} from '../bignumber/compat-bignumber-instance.js';
import {
  createCompatMap,
  createCompatMatrixFromFunction,
  createCompatRangeDispatch,
  createCompatReshape,
  guardCompatRangeZeroStep,
  normalizeCompatRotationMatrix,
} from '../parity/mathjs-parity-1785-surfaces.js';
import { TRANSFORM_KEYS } from '../expression/g13-transforms.js';
import { applyG08CompatOverrides } from '../complex/g08-inverse-hyperbolic-compat.js';
import { createCompatAtan2 } from '../dispatch/compat-atan2-sparse.js';
import {
  ATAN2_QUADRANT_PRECISION_LIMIT,
  compatDecimalAtan2Boundary,
} from '../bignumber/compat-bignumber-trig.js';
import { decimalRoundingFromCode } from '@danielsimonjr/mathts-core/internal';
import { createCompatTrigOverrides } from '../complex/compat-trig-overrides.js';
import { compatFreqz, compatZpk2tf } from '../dispatch/compat-signal-factories.js';
import { mathjsNames, type MathJsRuntimeName } from '../parity/parity-names.generated.js';
import { COMPAT_INTERNAL_NAMES, type CompatInternalName } from './internal-names.generated.js';
import { createPrototypeLevels, definePrototypeAccessor } from './instance-layout.js';
import { UNARY_NUMBER_FAST_PATH, type UnaryNumberFastPath } from '../dispatch/number-fast-path.js';
import { chainTypedFromInstance, createChain } from './chain-create.js';
import {
  normalizeInstanceFormatOptions,
  wrapParseNodeForCompatToString,
} from '../fraction/fraction-format-parity.js';
import { CompatComplexBase, toCompatComplex } from '../complex/mathjs-complex-prototype.js';
import { compatConstantReaders, type CompatConstantName } from './instance-constants.js';
import type { BigNumber as ConfiguredBigNumber } from '@danielsimonjr/mathts-core';
import {
  BigNumber as NativeBigNumber,
  Complex as CompatComplex,
  isBigNumber,
  mathTyped,
} from '@danielsimonjr/mathts-core';
import { isMathjsFraction, mathjsFractionClass } from '../fraction/mathjs-fraction-class.js';
import {
  wireMathjsInstanceApi,
  type CompatCompileWithOptions,
  type CompatEvaluateOptions,
  type CompatEvaluateWithOptions,
  type CompatExpressionLayers,
  type WiredCompatInstance,
} from './instance-api.js';
import {
  applyMathjsErrorBoundaries,
  toMathjsError,
  withMathjsErrors,
} from '../errors/error-mapping.js';
import {
  factorial as compatFactorial,
  subset as namedSubset,
} from '../errors/error-boundary-exports.js';
import { bindInstanceSerialization } from '../serialization/serialization.js';
import { parseMathjsNumberLiteral } from '../expression/mathjs-number-literal.js';
import { wrapCompatUnitSources } from '../units/mathjs-unit.js';
import { patchCompatUnitDenormalize } from '../units/patch-unit-denormalize.js';
import { createG07LogicalParity } from '../parity/g07-logical-parity.js';
import { createCompatBernoulli } from '../parity/mathjs-parity-g06.js';
import {
  compatLinalg,
  isNativeMatrix,
  LINALG_NAMES,
  mapLinalgResult,
  promoteMatrixResult,
} from '../linear-algebra/index.js';
import { namedCompatNthRoots } from '../complex/complex-results.js';
import { namedCompatAcosh, namedCompatAsech } from '../complex/named-complex-trig.js';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import * as internalFactories from '@danielsimonjr/mathts-functions/internal/factories';
import {
  createCompatArg,
  createCompatErfExpression,
  keepSurface,
  createForeignScalarConverter,
  FRACTION_TO_BIGNUMBER_ERROR,
  withConvertedScalars,
  withCountBoolean,
  withFixedArity,
  withIdentityValidation,
  withFractionRejection,
  isMatrixLikeValue,
} from '../parity/mathjs-parity-g02.js';
import {
  adoptCompatMatrix,
  removeCompatImmutableOwnMarkers,
} from '../matrix/compat-matrix-model.js';
import { isCompatWrappedMatrix } from '../matrix/compat-matrix-ownership.js';
import {
  inheritMatrixDatatype,
  type CompatMatrixCtors,
  promoteToCompatMatrix,
} from '../matrix/compat-matrix-promotion.js';
import { createCompatNumeric, createCompatRandomInstance } from '../errors/mathjs-parity-errors.js';
import { isComplex } from '@danielsimonjr/mathts-core';
import {
  createCompatSubsetG09,
  installG09BridgeMatrixSubsetPatch,
} from '../parity/mathjs-parity-g09.js';
import {
  createSymbolicAlgebra,
  registerNodesOnlySimplifyConstant,
} from '../expression/symbolic-algebra.js';
import { rebuildWithNodeClasses } from '../expression/compat-node-rebuild.js';
import { compatMathjsSolveODE } from '../parity/mathjs-parity-g05.js';
import { createCompatGeometry } from '../geometry/mathjs-geometry-parity.js';
import {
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
} from './instance-shared-overrides.js';
import type { NamedXgcd } from './instance-shared-overrides.js';
import {
  MATHJS_KERNEL_FUNCTION_NAMES,
  bindKernelFunction,
  createKernelArgumentConverter,
  createMathjsKernel,
  toMathjsKernelError,
  type KernelBinding,
  type KernelResolver,
} from '../dispatch/mathjs-kernel.js';
import { mathjsStatisticsOverrides } from '../statistics/mathjs-statistics.js';
import { sharedKernelFunction } from '../dispatch/mathjs-shared-kernel.js';
import { bindSparseCellZeroTest } from '../matrix/sparse-structural-zero.js';
import {
  withSparseConstructorTolerance,
  withSparseFactoryTolerance,
} from '../matrix/compat-sparse-construction.js';
import type {
  MathJSConfig,
  FunctionsRuntimeConfig as RuntimeConfig,
} from '../types/config-types.js';
import * as baseShims from '../factories/shims.js';

export type { MathJSConfig } from '../types/config-types.js';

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
const all: typeof allFactories = /* #__PURE__ */ Object.freeze(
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
  eigs: typeof import('../linear-algebra/named.js').eigs;
  lup: typeof import('../linear-algebra/named.js').lup;
  slu: typeof import('../linear-algebra/named.js').slu;
  qr: typeof import('../linear-algebra/named.js').qr;
  lsolve: import('../linear-algebra/named.js').CompatTriangularSolve;
  usolve: import('../linear-algebra/named.js').CompatTriangularSolve;
  lsolveAll: import('../linear-algebra/named.js').CompatTriangularSolveAll;
  usolveAll: import('../linear-algebra/named.js').CompatTriangularSolveAll;
  lusolve: import('../linear-algebra/named.js').CompatLusolve;
  createUnit: import('../types/config-types.js').CompatCreateUnit;
  schur: typeof import('../linear-algebra/named.js').schur & typeof mathFunctions.schur;

  rotationMatrix: import('../types/collection-types.js').CompatRotationMatrix;
  diff: import('../types/collection-types.js').CompatNumberDiff;
  matrixFromFunction: import('../types/collection-types.js').CompatMatrixFromFunction;
  row: typeof import('../errors/error-boundary-exports.js').row;
  column: typeof import('../errors/error-boundary-exports.js').column;
  matrixFromRows: typeof namedCompatMatrixFromRows;
  matrixFromColumns: typeof namedCompatMatrixFromColumns;
  /** Fluent chain: `math.chain(x).add(3).done()`. */
  chain: ReturnType<typeof createChain>['chain'];
  /** Chain constructor bound to this instance. */
  Chain: ReturnType<typeof createChain>['Chain'];
  create: (input?: CompatInstanceCreateInput, options?: Partial<MathJSConfig>) => MathInstance;
  Parser: WiredCompatInstance['Parser'];
  /** Create a stateful parser for this instance. */
  parser: () => ReturnType<typeof mathFunctions.parser>;
  /** Create a stateful parser with explicit compatibility policy options. */
  parserWithOptions: (options: CompatEvaluateOptions) => ReturnType<typeof mathFunctions.parser>;
  on: WiredCompatInstance['on'];
  off: WiredCompatInstance['off'];
  once: WiredCompatInstance['once'];
  /** mathjs expression API: the transform functions and the mathWithTransform scope (#1572). */
  expression: CompatExpressionLayers;

  // Configuration
  config: ((newConfig?: Partial<MathJSConfig>) => MathJSConfig) &
    Omit<ReturnType<typeof internalFactories.factory_compatBridge.configFactory>, never>;

  /** mathjs extension API — register functions visible to `evaluate`. */
  import: (
    functions: unknown,
    options?: { override?: boolean; silent?: boolean; wrap?: boolean }
  ) => void;
  /** mathjs typed-function dispatcher for custom overloads, with the whole `mathTyped` registry surface. */
  typed: WiredCompatInstance['typed'];
  /** Parse a string or a collection of expressions. */
  parse: CompatParse;
  clone: CompatNodeClone;
  resolve: CompatResolve;
  simplify: import('../types/expression-types.js').CompatSimplify;
  derivative: CompatDerivative;
  polynomialRoot: Arithmetic.CompatPolynomialRoot;
  /** Compile an expression or a collection of expressions in this instance. */
  compile: WiredCompatInstance['compile'];
  /** Compile expressions with explicit compatibility policy options. */
  compileExpr: CompatCompileWithOptions;
  /** Evaluate an expression or a collection of expressions in this instance. */
  evaluate: WiredCompatInstance['evaluate'];
  /** Evaluate with an explicit compatibility expression policy. */
  evaluateWithOptions: CompatEvaluateWithOptions;
  reviver: (key: string, value: unknown) => unknown;
  replacer: (key: string, value: unknown) => unknown;
  subset: (...args: unknown[]) => unknown;
  unit: CompatUnitFunction;
  rationalize: import('../types/expression-types.js').CompatRationalize;
  splitUnit: import('../types/expression-types.js').CompatSplitUnit &
    typeof mathFunctions.splitUnit;
  xgcd: NamedXgcd;
  /** The type name of any value. */
  typeOf: ((value: unknown) => string) & typeof mathFunctions.typeOf;

  // Type creation
  complex: typeof baseShims.complex;
  fraction: typeof baseShims.fraction;
  bignumber: typeof baseShims.bignumber;
  matrix: typeof baseShims.matrix;
  sparse: typeof baseShims.sparse;

  // Arithmetic
  add: Arithmetic.CompatNamespaceAdd;
  subtract: Arithmetic.CompatSubtract;
  multiply: Arithmetic.CompatMultiply;
  divide: Arithmetic.CompatDivide;
  dotDivide: Arithmetic.CompatDotDivide;
  dotMultiply: Arithmetic.CompatDotMultiply;
  dotPow: Arithmetic.CompatDotPow;
  pow: Arithmetic.CompatTypedArithmetic;
  compareText: typeof namedCompareText;
  equalText: typeof namedEqualText;
  toBest: typeof namedToBest;
  lgamma: typeof namedLgamma;
  sqrt: Arithmetic.CompatSqrt;
  abs: Arithmetic.CompatAbs;
  exp: Arithmetic.CompatExp;
  cube: Arithmetic.CompatCube;
  cbrt: Arithmetic.CompatCbrt;
  log: Arithmetic.CompatLog;
  nthRoots: typeof namedCompatNthRoots;

  // Trigonometry
  sin: PublicSin;
  cos: typeof baseShims.cos;
  tan: typeof baseShims.tan;
  asin: typeof baseShims.asin;
  acos: typeof baseShims.acos;
  atan: typeof baseShims.atan;
  atan2: Arithmetic.CompatAtan2;
  bernoulli: Arithmetic.CompatBernoulli;

  // Statistics
  quantileSeq: import('../types/compat-statistics-types.js').CompatQuantile;
  median: CompatMedian;
  mode: CompatMode;
  sum: typeof baseShims.sum;
  mean: CompatMean;
  std: typeof baseShims.std;
  variance: typeof baseShims.variance;
  min: typeof baseShims.min;
  max: typeof baseShims.max;

  // Number theory
  gcd: Arithmetic.CompatGcd;
  lcm: Arithmetic.CompatLcm;
  hypot: Arithmetic.CompatHypot;

  // Predicates and counting
  isBounded: import('../types/compat-predicate-types.js').CompatIsBounded;
  isFinite: import('../types/compat-predicate-types.js').CompatIsFinite;
  count: import('../types/compat-predicate-types.js').CompatCount;

  // Rounding
  fix: Arithmetic.CompatRounding;
  round: Arithmetic.CompatRounding;
  floor: Arithmetic.CompatRounding;
  ceil: Arithmetic.CompatRounding;

  // Complex-specific
  conj: typeof baseShims.conj;
  re: typeof baseShims.re;
  im: typeof baseShims.im;
  arg: typeof baseShims.arg;

  // Matrix-specific
  concat: CompatConcat;
  map: CompatVectorMap;
  filter: CompatVectorFilter;
  forEach: CompatVectorForEach;
  transpose: typeof baseShims.transpose;
  det: typeof baseShims.det;
  identity: typeof baseShims.identity;
  zeros: typeof mathFunctions.zeros;
  ones: typeof baseShims.ones;
  size: typeof mathFunctions.size;

  // Type checking
  isComplex: typeof baseShims.isComplex_;
  isFraction: typeof baseShims.isFraction_;
  isBigNumber: typeof baseShims.isBigNumber_;
  isNumber: typeof baseShims.isNumber_;
  isMatrix: typeof baseShims.isMatrix;

  // Constants
  i: typeof baseShims.i;
  pi: typeof baseShims.pi;
  e: typeof baseShims.e;
  phi: typeof baseShims.phi;
  tau: typeof baseShims.tau;
  LN2: typeof baseShims.LN2;
  LN10: typeof baseShims.LN10;
  LOG2E: typeof baseShims.LOG2E;
  LOG10E: typeof baseShims.LOG10E;
  SQRT2: typeof baseShims.SQRT2;
  SQRT1_2: typeof baseShims.SQRT1_2;
  Infinity: typeof baseShims.Infinity_;
  NaN: typeof baseShims.NaN_;
  /** The legacy MathJS declaration names this absent sentinel. */
  uninitialized?: undefined;
}

/**
 * The compat instance: every export of the functions namespace (`create(all)` surfaces
 * them all) except the internal names (#1216) with the compat-specific members above taking precedence. No index signature.
 */
type MathInstanceMembers = Omit<
  typeof mathFunctions,
  | keyof MathInstanceOverrides
  | keyof typeof instanceSymbols
  | CompatInternalName
  | CompatConstantName
> &
  Omit<MathInstanceOverrides, CompatConstantName> &
  Omit<typeof instanceSymbols, CompatConstantName> &
  Record<CompatConstantName, number | ConfiguredBigNumber>;

/** Public instance interface that consumers can augment with functions installed by import(). */
export interface MathJsInstance extends MathInstanceMembers {}

/** Runtime own keys omitted by the pinned MathJsInstance declaration. */
type RuntimeOnlyName =
  | 'ArgumentsError'
  | 'BigNumber'
  | 'Chain'
  | 'Complex'
  | 'DenseMatrix'
  | 'DimensionError'
  | 'E'
  | 'FibonacciHeap'
  | 'Fraction'
  | 'Help'
  | 'ImmutableDenseMatrix'
  | 'Index'
  | 'IndexError'
  | 'PI'
  | 'Parser'
  | 'Range'
  | 'ResultSet'
  | 'Spa'
  | 'SparseMatrix'
  | 'addScalar'
  | 'bin'
  | 'combinationsWithRep'
  | 'coulombConstant'
  | 'divideScalar'
  | 'emit'
  | 'equalScalar'
  | 'false'
  | 'hex'
  | 'invmod'
  | 'lsolveAll'
  | 'multiplyScalar'
  | 'null'
  | 'oct'
  | 'off'
  | 'on'
  | 'once'
  | 'solveODE'
  | 'subtractScalar'
  | 'true'
  | 'usolveAll';

/** Factory dependency names declared by MathJS, including consumer instance augmentations. */
export type MathJsFunctionName =
  | 'uninitialized'
  | Exclude<MathJsRuntimeName, RuntimeOnlyName>
  | Exclude<keyof MathJsInstance, keyof MathInstanceMembers>;

/** The MathTS name for the public compatibility instance. */
export type MathInstance = MathJsInstance;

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
export const compatArgDefault = createCompatArg(instanceSymbols.BigNumber);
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

// The native relational factories use the compatibility registry for signature ordering.
const RELATIONAL_TYPED_FACTORIES = new Set(['compare', 'equal', 'equalScalar']);

/** Already applies `runWithConfig` / parity logic — skip the generic wrapper (#1780). */
const SELF_SCOPED_FUNCTION_KEYS = new Set<string>([
  'bignumber',
  'Fraction',
  'Index',
  'Range',
  'Spa',
  // #1788: the kernel functions run in the instance scope themselves.
  ...MATHJS_KERNEL_FUNCTION_NAMES.filter((name) => !RELATIONAL_TYPED_FACTORIES.has(name)),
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
  copyFunctionSurface(raw, front, raw.name, configured.length);
  return front;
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

/** Translate solver errors while preserving the exact value thrown by a residual callback. */
function withResidualErrors(fn: (...args: unknown[]) => unknown, derivativeOptions = false) {
  const { wrapped } = {
    wrapped(this: unknown, ...args: unknown[]): unknown {
      let callbackError: unknown = {};
      const guardCallback = (callback: unknown) => {
        if (typeof callback !== 'function') return callback;
        return function (this: unknown, ...values: unknown[]) {
          try {
            return Reflect.apply(callback, this, values);
          } catch (error) {
            callbackError = error;
            throw error;
          }
        };
      };
      if (typeof args[0] === 'function') args[0] = guardCallback(args[0]);
      const options = args[2];
      if (derivativeOptions && options !== null && typeof options === 'object') {
        args[2] = new Proxy(
          {},
          {
            get(_target, key) {
              const value = Reflect.get(options, key);
              return key === 'fprime' || key === 'fprime2' ? guardCallback(value) : value;
            },
          }
        );
      }
      try {
        return Reflect.apply(fn, this, args);
      } catch (error) {
        throw Object.is(error, callbackError) ? error : toMathjsError(error);
      }
    },
  };
  copyFunctionSurface(fn, wrapped);
  return wrapped;
}

// These native-only extensions do not take user callbacks. Their public instance
// wrappers already catch errors on both the numeric fast path and the general path.
const extensionErrorNames = new Set([
  'linsolve',
  'ldl',
  'ols',
  'matrixPower',
  'lfilterZi',
  'katzCentrality',
  'mahalanobis',
  'hotellingT2',
  'lerchPhi',
  'coulombF',
  'coulombG',
  'noncentralChi2CDF',
  'noncentralFCDF',
  'noncentralTCDF',
  'vonMisesPDF',
  'normalDist',
  'betaDist',
  'binomialDist',
  'weibullDist',
  'chiSquaredDist',
  'exponentialDist',
  'fDist',
  'logNormalDist',
  'poissonDist',
  'tDist',
  'negativeBinomialDist',
  'paretoDist',
  'rayleighDist',
  'gumbelDist',
  'invGaussDist',
  'jacobiSN',
  'jacobiCN',
  'jacobiDN',
]);

function wrapWithInstanceConfig<T extends (...args: unknown[]) => unknown>(
  fn: T,
  currentConfig: MathJSConfig,
  usesOverlay: () => boolean,
  BigNumberCtor: CompatDecimalBigNumberCtor = CompatBigNumberCtor,
  boundary: TypedErrorBoundaryOptions = {}
): T {
  const name = boundary.name;
  const projectExtension = name !== undefined && extensionErrorNames.has(name);
  const publicFunction = name !== undefined && mathjsNames.has(name) && /^[a-z]/.test(name);
  const projectErrors = projectExtension || (name !== undefined && mathjsNames.has(name));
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
    const finish = (raw: unknown): unknown => {
      const coerced = coerceBigNumberResultForNumberMode(currentConfig, callArgs, raw);
      return keepsUnaryBigNumberOwner(callArgs, coerced)
        ? coerced
        : compatDecimalResult(coerced, BigNumberCtor);
    };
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
  // These wrappers expose the public API name. Alias functions and constructors
  // retain the MathJS name already supplied by their adapter.

  let length = fn.length;
  // MathJS typed functions expose two parameters, including variadic adapters.
  if (publicFunction && (length === 0 || name === 'matrix' || 'signatures' in fn)) {
    length = name === 'resize' ? 3 : 2;
  }
  copyFunctionSurface(
    fn,
    wrapped,
    publicFunction && name !== 'apply' && name !== 'erf' ? name : undefined,
    length
  );
  if (projectExtension && 'signatures' in fn) {
    const implementations = fn.signatures as Record<string, (...args: never[]) => unknown>;
    const typed = mathTyped(
      name,
      Object.fromEntries(
        Object.entries(implementations).map(([signature, implementation]) => [
          signature,
          withMathjsErrors(implementation),
        ])
      )
    );
    for (const key of ['signatures', '_typedFunctionData']) {
      Object.defineProperty(wrapped, key, Object.getOwnPropertyDescriptor(typed, key)!);
    }
  }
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
export function createCompatInstance(
  factories: CompatFactoryInput | undefined,
  config: Partial<MathJSConfig> = {},
  isDefault = false,
  matrixOwners?: Pick<CompatMatrixCtors, 'DenseMatrix' | 'SparseMatrix'>,
  resultSetOwner?: typeof instanceSymbols.ResultSet,
  bigNumberOwner?: typeof instanceSymbols.BigNumber
): MathInstance {
  if (!isCompleteFactoryBundle(factories)) {
    return createSelectedCompatInstance(factories, config) as unknown as MathInstance;
  }

  const defaultsAtCreate = readCompatibilityDefaults();
  const configBaseline: MathJSConfig = {
    ...defaultsAtCreate,
    ...config,
  };
  const createdWithCustomConfig = instanceConfigUsesOverlay(configBaseline, defaultsAtCreate);
  const currentConfig: MathJSConfig = { ...configBaseline };
  const readSparseTolerances = () => currentConfig;

  const booleanTyped = internalFactories.factory_compatBridge.createCompatTyped();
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
  installG09BridgeMatrixSubsetPatch(mathFunctions.matrix([]));

  const compatGeometry = createCompatGeometry({
    config: currentConfig,
    scope: (name) => instance[name],
  });

  // The overlay decision diffs every config key. Each wrapped call used to repeat that
  // diff (a Set per call, #889); it now recomputes only after config() changes the config.
  const constantOwners = { ...constantFactories };
  let configGeneration = 0;
  let decidedGeneration = -1;
  let overlayNeeded = createdWithCustomConfig;
  // Always give `create(all)` its own Unit class. Patching `typeConverters` on
  // `instanceSymbols.Unit` would mutate the shared native constructor that
  // functions/core use (#1551).
  const localUnits = wrapCompatUnitSources(
    internalFactories.factory_compatBridge.createCompatUnitSources(currentConfig),
    () => currentConfig.number
  );
  // Filled when the instance BigNumber class is built (below). mathjs applies
  // a precision config change onto that class and leaves a direct
  // `BigNumber.precision = n` assignment in place until then.
  let applyInstanceBigNumberPrecision: () => void = () => {};
  const instanceConfig = internalFactories.factory_compatBridge.configFactory(
    currentConfig as RuntimeConfig,
    (event, current, previous, changes) => {
      configGeneration += 1;
      localUnits.update(current, previous);
      if (current.precision !== previous.precision) {
        applyInstanceBigNumberPrecision();
      }
      const changed =
        current.number !== previous.number || current.precision !== previous.precision;
      for (const [key, read] of Object.entries(constantReaders)) {
        if (Object.isFrozen(instance)) continue;
        if (Object.hasOwn(constantFactories, key)) {
          const name = key as keyof typeof constantFactories;
          if (constantOwners[name] !== constantFactories[name]) continue;
          const descriptor = Object.getOwnPropertyDescriptor(instance, key);
          // Replacing an existing accessor puts the instance in V8 dictionary mode.
          if (descriptor?.set || (descriptor && !descriptor.configurable)) instance[key] = read();
          else if (descriptor || Object.isExtensible(instance))
            defineInstanceConstant(instance, key, read());
        } else if (changed) instance[key] = read();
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

  const bigNumberSource = isDefault
    ? bindDefaultBigNumberConfig(currentConfig, usesOverlay)
    : createInstanceBigNumberSource(() => currentConfig, usesOverlay, bigNumberOwner);
  applyInstanceBigNumberPrecision = bigNumberSource.applyPrecision;
  const { BigNumber: instanceBigNumberClass, bignumber: scopedBignumber } = bigNumberSource;
  // mathjs builds a new Matrix for each create() call. The named export and the
  // default instance share one. Another create() must not see those matrices
  // as `instanceof` its Matrix, and the other way around.
  const instanceMatrix = isDefault
    ? compatMatrixConstructors.Matrix
    : createFreshCompatMatrixClass();
  const instanceMatrixCtors = {
    ...compatMatrixConstructors,
    Matrix: instanceMatrix,
    DenseMatrix:
      matrixOwners?.DenseMatrix ??
      withMatrixOwnership(
        compatMatrixConstructors.DenseMatrix,
        Reflect.construct,
        isDefault,
        instanceMatrix
      ),
    SparseMatrix:
      matrixOwners?.SparseMatrix ??
      withSparseConstructorTolerance(
        compatMatrixConstructors.SparseMatrix,
        readSparseTolerances,
        scopedBignumber,
        isDefault,
        instanceMatrix
      ),
  };
  if (!matrixOwners) {
    const ImmutableDenseMatrix = allFactories.createImmutableDenseMatrixClass({
      DenseMatrix: instanceMatrixCtors.DenseMatrix,
      smaller: mathFunctions.smaller,
    } as Parameters<typeof allFactories.createImmutableDenseMatrixClass>[0]);
    Object.defineProperty(ImmutableDenseMatrix.prototype, COMPAT_MATRIX_WRAPPER, {
      value: 'immutable',
    });
    const immutableSubset = ImmutableDenseMatrix.prototype.subset;
    Object.defineProperty(ImmutableDenseMatrix.prototype, 'subset', {
      value: function subset(_index: unknown, _replacement?: unknown, _defaultValue?: unknown) {
        const result = Reflect.apply(immutableSubset, this, arguments);
        return result instanceof ImmutableDenseMatrix
          ? removeCompatImmutableOwnMarkers(result)
          : result;
      },
    });
    instanceMatrixCtors.ImmutableDenseMatrix = new Proxy(ImmutableDenseMatrix, {
      apply() {
        throw new SyntaxError(NEW_OPERATOR_MESSAGE);
      },
      construct(target, args, newTarget) {
        return removeCompatImmutableOwnMarkers(Reflect.construct(target, args, newTarget));
      },
    }) as typeof instanceMatrixCtors.ImmutableDenseMatrix;
  }

  const scopedMatrix = withMatrixConstructorSignatures(
    withSparseFactoryTolerance(baseShims.matrix, readSparseTolerances, true, instanceMatrixCtors)
  );
  const scopedSparse = withSparseFactoryTolerance(
    baseShims.sparse,
    readSparseTolerances,
    false,
    instanceMatrixCtors
  );
  const compatSubset = createCompatSubsetG09(
    mathFunctions.subset as (...args: never[]) => unknown,
    {
      add: mathFunctions.add as (...args: unknown[]) => unknown,
      zeros: mathFunctions.zeros as (dims: number | number[]) => unknown,
      matrix: scopedMatrix as (...args: unknown[]) => unknown,
      sparse: scopedSparse as (...args: unknown[]) => unknown,
    },
    () => currentConfig.legacySubset === true
  );
  const compatArg = createCompatArg(instanceBigNumberClass);

  // mathjs binds `create` of an instance to its factories (`create.bind(null,
  // factories)`): the first argument is the config, and a second one is ignored.
  function create(input?: CompatInstanceCreateInput): MathInstance {
    return createCompatInstance(factories, input as Partial<MathJSConfig> | undefined);
  }

  const originalSurface: Record<string, unknown> = { ...mathFunctions, ...instanceSymbols };
  // The named surface supplies matrix owners without enabling default config behavior.
  if (!matrixOwners) {
    Object.assign(
      originalSurface,
      createCompatCollectionSymbols(
        instanceMatrixCtors.ImmutableDenseMatrix,
        isDefault ? instanceSymbols.Range : undefined
      )
    );
  }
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
          DenseMatrix: instanceMatrixCtors.DenseMatrix,
          SparseMatrix: instanceMatrixCtors.SparseMatrix,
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

  const convertShapeScalar = (value: unknown) =>
    isMatrixLikeValue(value) ? value : convertForeignScalar(value);
  const compatResize = allFactories.createResize({
    config: currentConfig,
    matrix: baseShims.matrix,
  });
  const compatDiag = allFactories.createDiag({
    typed: internalFactories.factory_compatBridge.createCompatTyped(),
    matrix: mathFunctions.matrix,
    DenseMatrix: internalFactories.factory_compatBridge.constructors.DenseMatrix,
    SparseMatrix: internalFactories.factory_compatBridge.constructors.SparseMatrix,
  });
  let shapeTyped: ShapeRegistry | undefined;
  const getShapeTyped = () => (shapeTyped ??= createRelationalTyped(instance) as ShapeRegistry);
  const shapeWithSignatures = (
    name: Parameters<typeof withShapeBigintDimensions>[0],
    construct: Parameters<typeof withShapeBigintDimensions>[1]
  ) =>
    withShapeBigintDimensions(
      name,
      construct,
      getShapeTyped,
      (...args) =>
        Reflect.apply(instance[name] as (...values: unknown[]) => unknown, instance, args),
      (value) => adoptCompatMatrix(value, instanceMatrixCtors)
    );
  const clone = withFixedArity('clone', 1, (...args: unknown[]) => {
    const result = (mathFunctions.clone as (...a: unknown[]) => unknown)(...args);
    return promoteToCompatMatrix(result, {
      DenseMatrix: instanceMatrixCtors.DenseMatrix,
      SparseMatrix: instanceMatrixCtors.SparseMatrix,
      ImmutableDenseMatrix: instanceMatrixCtors.ImmutableDenseMatrix,
    });
  });
  let typedClone: ReturnType<ShapeRegistry> | undefined;
  defineLazyTypedSurface(clone, () => (typedClone ??= getShapeTyped()('clone', { any: clone })));
  const matrixFromFunction = createCompatMatrixFromFunction(
    mathFunctions.matrixFromFunction as (...args: unknown[]) => unknown,
    instanceMatrixCtors
  );
  let typedMatrixFromFunction: ReturnType<ShapeRegistry> | undefined;
  defineLazyTypedSurface(matrixFromFunction, () => {
    if (typedMatrixFromFunction) return typedMatrixFromFunction;
    const nativeSignatures = mathFunctions.matrixFromFunction.signatures;
    const signatures = Object.fromEntries(
      Object.entries(nativeSignatures).map(([key, signature]) => [
        key,
        setFunctionMetadata(
          (...args: unknown[]) =>
            Reflect.apply(
              instance.matrixFromFunction as (...values: unknown[]) => unknown,
              instance,
              args
            ),
          'length',
          signature.length
        ),
      ])
    );
    return (typedMatrixFromFunction = getShapeTyped()('matrixFromFunction', signatures));
  });
  const flat: Record<string, unknown> = {
    // Full @danielsimonjr/mathts-functions namespace — det, integrate, eigs,
    // simplify, and the rest. The compat-specific shims below overlay it.
    ...originalSurface,
    create: create.bind(null),

    // #1788: relational and statistics functions of the mathjs kernel.
    ...kernelFunctions,

    // Per-instance config — does not mutate the functions singleton; wrapped
    // methods run under runWithConfig(currentConfig, …).
    config: instanceConfig,

    // Type creation
    complex: baseShims.complex,
    fraction: baseShims.fraction,
    bignumber: scopedBignumber,
    matrix: scopedMatrix,
    sparse: scopedSparse,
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
    isPositive: bindShim(baseShims.isPositive, instanceBigNumberClass),
    isNegative: bindShim(baseShims.isNegative, instanceBigNumberClass),
    isInteger: bindShim(baseShims.isInteger, instanceBigNumberClass),
    isPrime: bindShim(baseShims.isPrime, instanceBigNumberClass),
    isZero: bindShim(baseShims.isZero, instanceBigNumberClass),

    // Trigonometry — #1587: a Fraction argument throws the mathjs conversion error.
    sin: withFractionRejection(baseShims.sin, 1),
    cos: withFractionRejection(baseShims.cos, 1),
    tan: withFractionRejection(baseShims.tan, 1),
    asin: withFractionRejection(baseShims.asin, 1),
    acos: withFractionRejection(baseShims.acos, 1),
    atan: withFractionRejection(baseShims.atan, 1),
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
            const outPrec = instanceBigNumberClass.precision;
            const prev = NativeBigNumber.config();
            try {
              NativeBigNumber.config({ precision: outPrec + 8 });
              const pastQuadrantLimit = outPrec > ATAN2_QUADRANT_PRECISION_LIMIT;
              let y = aBn ? compatDecimalText(a) : Number(a);
              let x = bBn ? compatDecimalText(b) : Number(b);
              if (pastQuadrantLimit) {
                y = compatDecimalText(new instanceBigNumberClass(y));
                x = compatDecimalText(new instanceBigNumberClass(x));
              }
              const yVal = new NativeBigNumber(y);
              const xVal = new NativeBigNumber(x);
              if (yVal.isZero() || xVal.isZero() || !yVal.isFinite() || !xVal.isFinite()) {
                return new instanceBigNumberClass(
                  compatDecimalAtan2Boundary(y, x, instanceBigNumberClass, outPrec)
                );
              }
              // A finite quotient in the left half-plane needs the reference π table.
              if (
                pastQuadrantLimit &&
                xVal.isNegative() &&
                yVal.e - xVal.e <= instanceBigNumberClass.maxE
              ) {
                // The reference leaves its guard precision and truncation mode on failure.
                if (isValidInstancePrecision(outPrec + 4)) {
                  Reflect.set(instanceBigNumberClass, 'precision', outPrec + 4);
                }
                instanceBigNumberClass.rounding = 1;
                throw new Error('[DecimalError] Precision limit exceeded');
              }
              const rounding = decimalRoundingFromCode(instanceBigNumberClass.rounding);
              const order = yVal.e - xVal.e;
              let rounded: NativeBigNumber;
              if (
                pastQuadrantLimit &&
                xVal.isPositive() &&
                2 * order <= -outPrec - 8 &&
                order - outPrec - 7 >= Math.max(prev.minExponent, instanceBigNumberClass.minE) &&
                instanceBigNumberClass.maxE >= 9
              ) {
                // MathJS truncates the quotient before atan. Here the cubic correction
                // is below the last quotient digit, but always points toward zero.
                NativeBigNumber.config({ precision: outPrec + 4, rounding: 'down' });
                const q = yVal.divide(xVal);
                NativeBigNumber.config({ precision: outPrec, rounding });
                const sticky = new NativeBigNumber('1e' + (q.e - outPrec - 5));
                rounded = q.isNegative() ? q.add(sticky) : q.subtract(sticky);
              } else {
                rounded = NativeBigNumber.atan2(yVal, xVal).roundToPrecision(outPrec, rounding);
              }
              return new instanceBigNumberClass(rounded.toString());
            } finally {
              NativeBigNumber.config(prev);
            }
          }
        }
        return (baseShims.atan2 as (...a: unknown[]) => unknown)(...args);
      };
      return withFractionRejection(
        createCompatAtan2(atan2BigNumberAndTyped, {
          DenseMatrix: instanceMatrixCtors.DenseMatrix,
          SparseMatrix: instanceMatrixCtors.SparseMatrix,
          withConfig: (operation) =>
            compatDecimalResult(
              mathFunctions.runWithConfig(currentConfig, operation),
              instanceBigNumberClass
            ),
        }),
        2
      );
    })(),

    hasNumericValue: namedHasNumericValue,
    isBounded: namedIsBounded,
    isFinite: namedIsFinite,
    isNumeric: namedIsNumeric,

    // Complex-specific
    conj: baseShims.conj,
    re: baseShims.re,
    im: baseShims.im,
    // #1550: the native `arg` keeps a BigNumber operand a BigNumber.
    arg: compatArg,

    // Matrix-specific
    transpose: baseShims.transpose,
    det: baseShims.det,
    identity: shapeWithSignatures(
      'identity',
      withFractionRejection(
        withConvertedScalars(convertForeignScalar, withIdentityValidation(baseShims.identity))
      )
    ),
    zeros: shapeWithSignatures(
      'zeros',
      withFractionRejection(withConvertedScalars(convertShapeScalar, baseShims.zeros))
    ),
    ones: shapeWithSignatures(
      'ones',
      withFractionRejection(withConvertedScalars(convertShapeScalar, baseShims.ones))
    ),
    size: mathFunctions.size,

    // Type checking
    isComplex: baseShims.isComplex_,
    isFraction: baseShims.isFraction_,
    isBigNumber: baseShims.isBigNumber_,
    isNumber: baseShims.isNumber_,
    isMatrix: baseShims.isMatrix,

    // Constants
    i: baseShims.i,
    pi: baseShims.pi,
    e: baseShims.e,
    phi: baseShims.phi,
    tau: baseShims.tau,
    LN2: baseShims.LN2,
    LN10: baseShims.LN10,
    LOG2E: baseShims.LOG2E,
    LOG10E: baseShims.LOG10E,
    SQRT2: baseShims.SQRT2,
    SQRT1_2: baseShims.SQRT1_2,
    Infinity: baseShims.Infinity_,
    NaN: baseShims.NaN_,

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
  const parityNames = mathjsNames;
  // Internal names of the functions namespace (#1216) are not surfaced: not own, not
  // inherited. A value that the caller supplies under such a name stays (#1250).
  const functionsNamespace = mathFunctions as unknown as Record<string, unknown>;
  const g08Overrides = applyG08CompatOverrides(
    {
      factory_asinh: internalFactories.factory_asinh,
      factory_acosh: namedCompatAcosh,
      factory_atanh: internalFactories.factory_atanh,
      acoth: mathFunctions.acoth,
      acsch: mathFunctions.acsch,
      asech: namedCompatAsech,
      factory_acsc: internalFactories.factory_acsc,
      factory_asec: internalFactories.factory_asec,
    },
    { predictable: () => Boolean(currentConfig.predictable) }
  );
  type TrigBase = (...args: unknown[]) => unknown;
  const compatTrigOverrides = createCompatTrigOverrides({
    getConfig: () => currentConfig,
    getBigNumberCtor: () => instanceBigNumberClass,
    bases: {
      sin: internalFactories.factory_sin,
      cos: internalFactories.factory_cos,
      tan: internalFactories.factory_tan,
      cot: internalFactories.factory_cot,
      sec: internalFactories.factory_sec,
      csc: internalFactories.factory_csc,
      asin: baseShims.asin as TrigBase,
      acos: baseShims.acos as TrigBase,
      atan: baseShims.atan as TrigBase,
      acot: internalFactories.factory_acot,
      asec: g08Overrides.asec,
      acsc: g08Overrides.acsc,
      sinh: internalFactories.factory_sinh,
      cosh: internalFactories.factory_cosh,
      tanh: internalFactories.factory_tanh,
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
  const g07Logical = createG07LogicalParity(instanceMatrixCtors, scopedMatrix);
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
    matrixOut: (values: unknown[]) => scopedMatrix(values),
  };
  const g18RangeCore = (...args: unknown[]) =>
    createCompatRangeDispatch(
      guardCompatRangeZeroStep(g18RangeNative),
      instanceBigNumberClass,
      (value) => baseShims.fraction(value),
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
        return scopedMatrix([
          ...arr.map((entry) => new instanceBigNumberClass(String(entry))),
          new instanceBigNumberClass(endText),
        ]);
      }
    }
    return normalizeCompatRangeResult(args, core, instanceBigNumberClass, (values) =>
      scopedMatrix(values)
    );
  };
  copyFunctionSurface(g18RangeNative as (...args: unknown[]) => unknown, g18Range);
  // #1790, #1846: the symbolic algebra of this instance. Its dependencies are members of the
  // finished instance, read at call time.
  const symbolicAlgebraHolder: { instance?: Record<string, unknown> } = {};
  const { bindRules, simplifyConstantOfNodes, ...symbolicAlgebra } = createSymbolicAlgebra({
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
    bernoulli: createCompatBernoulli(mathFunctions.bernoulli as (...args: unknown[]) => unknown, {
      convert: convertForeignScalar,
      BigNumberClass: instanceBigNumberClass,
      FractionClass: mathjsFractionClass as unknown as new (
        n: bigint,
        d: bigint
      ) => import('@danielsimonjr/mathts-core').Fraction,
      precision: () => currentConfig.precision ?? 64,
    }),
    erf: compatErf,
    factorial: compatFactorial,
    gamma: createCompatGamma(instanceBigNumberClass),
    nthRoots: namedCompatNthRoots,
    // #1587: count of a boolean is the string length; size/inv take one argument.
    count: withCountBoolean(mathFunctions.count),
    size: baseShims.size,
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
      const typed = internalFactories.factory_compatBridge.createCompatTyped()('format', {
        any: (value: unknown) => formatFn(value),
        'any, Object | function | number | BigNumber': (value: unknown, options: unknown) =>
          formatFn(value, options),
      });
      return setFunctionMetadata(typed, 'length', 2);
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
      const convert = (value: unknown) =>
        typeof value === 'string' ? parseMathjsNumberLiteral(value) : mathFunctions.number(value);
      const number = Object.assign(
        internalFactories.factory_compatBridge.createCompatTyped()('number', {
          '': () => 0,
          'number | string | BigNumber | bigint | Fraction | Unit | null | boolean': convert,
          'Unit, string | Unit | boolean': (
            value: { toNumeric(unit: unknown): unknown },
            unit: unknown
          ) => Number(value.toNumeric(typeof unit === 'boolean' ? String(unit) : unit)),
          'Array | Matrix': convert,
        }),
        { fromJSON: (mathFunctions.number as { fromJSON?: unknown }).fromJSON }
      );
      delete number.signatures.boolean;
      delete number.signatures['Unit,boolean'];
      return keepSurface(number, (...args: unknown[]) => {
        const [value] = args;
        if (args.length === 1 && (isBigNumberLike(value) || isMathjsFraction(value))) {
          return mathFunctions.number(value);
        }
        return number(...args);
      });
    })(),
    numeric: createCompatNumeric(mathFunctions.numeric as (...args: unknown[]) => unknown),
    boolean: internalFactories.factory_compatBridge.compatFactoryExports().createBoolean({
      typed: booleanTyped,
    }),
    bigint: internalFactories.factory_compatBridge.compatFactoryExports().createBigint({
      typed: internalFactories.factory_compatBridge.createCompatTyped(),
    }),
    ...g18Surface,
    range: g18Range,
    nullish: g07Logical.nullish,
    not: g07Logical.not,
    and: g07Logical.and,
    or: g07Logical.or,
    xor: g07Logical.xor,
    rotate: (...args: unknown[]) => {
      const fn = mathFunctions.rotate as (...args: unknown[]) => unknown;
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
        promoteToCompatMatrix(value, instanceMatrixCtors);
      const matrixFactory = scopedMatrix as (...args: unknown[]) => unknown;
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
    matrixFromRows: publishVectorBuilder(namedCompatMatrixFromRows),
    matrixFromColumns: publishVectorBuilder(namedCompatMatrixFromColumns),
    matrixFromFunction,
    reshape: createCompatReshape(
      mathFunctions.reshape as (...args: unknown[]) => unknown,
      instanceBigNumberClass
    ),
    ctranspose: (...args: unknown[]) => {
      const raw = (mathFunctions.ctranspose as (...a: unknown[]) => unknown)(...args);
      return promoteToCompatMatrix(inheritMatrixDatatype(raw, [args[0]]), {
        DenseMatrix: instanceMatrixCtors.DenseMatrix,
        SparseMatrix: instanceMatrixCtors.SparseMatrix,
        ImmutableDenseMatrix: instanceMatrixCtors.ImmutableDenseMatrix,
      });
    },
    subset: keepSurface(compatSubset, (...args: unknown[]) =>
      typeof args[0] === 'boolean'
        ? Reflect.apply(namedSubset, undefined, args)
        : adoptCompatMatrix(compatSubset(...args), instanceMatrixCtors)
    ),
    clone,
    concat: createConcatForShim({
      matrix: (...args: unknown[]) =>
        (instance.matrix as (...values: unknown[]) => unknown)(...args),
      isInteger: mathFunctions.isInteger,
    }),
    resize: (...args: unknown[]) => {
      if (args.length < 2 || args.length > 3) {
        throw new instanceSymbols.ArgumentsError('resize', args.length, 2, 3);
      }
      const [value, size] = args;
      if (typeof value === 'string' || size === null || size === undefined) {
        return Reflect.apply(compatResize, undefined, args);
      }
      if (!Array.isArray(size) && !baseShims.isMatrix(size)) {
        if (baseShims.isMatrix(value)) throw new TypeError('Array or Matrix expected');
        if ((size as { length?: unknown }).length === 0) {
          return Reflect.apply(compatResize, undefined, args);
        }
        throw new TypeError('Array expected');
      }
      const result = (mathFunctions.resize as (...a: unknown[]) => unknown)(...args);
      const promoted = promoteToCompatMatrix(inheritMatrixDatatype(result, [args[0]]), {
        DenseMatrix: instanceMatrixCtors.DenseMatrix,
        SparseMatrix: instanceMatrixCtors.SparseMatrix,
        ImmutableDenseMatrix: instanceMatrixCtors.ImmutableDenseMatrix,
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
    ...symbolicAlgebra,
  };
  const overriddenNames = Object.keys(compatDefaultOverrides).filter(
    (name) => originalSurface[name] === functionsNamespace[name]
  ) as (keyof typeof compatDefaultOverrides)[];
  for (const name of overriddenNames) {
    const raw = compatDefaultOverrides[name];
    flat[name] =
      typeof raw === 'function' && !isLazySetOperation(raw)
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
  const diag = withCompatInstanceSurface(
    createCompatDiag((...args) => {
      const value = args[0];
      const matrix = value as { size?: () => number[] };
      const size =
        baseShims.isMatrix(value) && typeof matrix.size === 'function' ? matrix.size() : [];
      const emptyVector =
        (Array.isArray(value) && value.length === 0) || (size.length === 1 && size[0] === 0);
      const diag = emptyVector ? compatDiag : mathFunctions.diag;
      return adoptCompatMatrix(Reflect.apply(diag, undefined, args), instanceMatrixCtors);
    }, instanceBigNumberClass),
    currentConfig,
    usesOverlay
  );
  flat.diag = Object.assign(diag, {
    signatures: Object.fromEntries(
      Object.entries(compatDiag.signatures).map(([key, signature]) => [
        key,
        setFunctionMetadata((...args: unknown[]) => diag(...args), 'length', signature.length),
      ])
    ),
  });
  flat.Unit = localUnits.Unit;
  // #1791 / #1843: the mathjs 15.3.0 linear algebra (see linear-algebra/scope.ts).
  // The BigNumbers of a part become the BigNumbers of the instance; `map` of a matrix gives
  // the class below the compat class, so the matrix is promoted again after it.
  const finishLinalgPart = (part: unknown, receiverOwner?: object): unknown => {
    const finished = compatDecimalResult(part, instanceBigNumberClass);
    const value = finished === part ? part : promoteMatrixResult(finished);
    const kind = compatMatrixKind(value);
    return (kind === 'dense' || kind === 'sparse') &&
      Object.hasOwn(Object.getPrototypeOf(value), COMPAT_MATRIX_WRAPPER)
      ? ownCompatMatrixResult(
          value,
          receiverOwner ??
            (kind === 'dense' ? instanceMatrixCtors.DenseMatrix : instanceMatrixCtors.SparseMatrix)
        )
      : value;
  };
  for (const name of LINALG_NAMES) {
    const fn = compatLinalg[name];
    const scalarDecimalMethods = name === 'divide' || name === 'multiply';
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
      let raw: unknown;
      if (
        scalarDecimalMethods &&
        args.length === 2 &&
        args.some(isBigNumber) &&
        args.every((arg) => typeof arg === 'number' || isBigNumber(arg))
      ) {
        const [left] = args;
        const Ctor =
          left instanceof CompatBigNumberCtor
            ? (left.constructor as typeof CompatBigNumberCtor)
            : instanceBigNumberClass;
        raw = internalFactories.factory_compatBridge.runWithBigNumberConfig(
          Ctor.precision,
          Ctor.rounding,
          run
        );
      } else {
        raw = usesOverlay() ? mathFunctions.runWithConfig(currentConfig, run) : run();
      }
      if (typeof raw !== 'object' || raw === null) return raw;
      const receiverKind = compatMatrixKind(args[0]);
      if (receiverKind) {
        const decomposition = raw as { R?: unknown; T?: unknown };
        const receiverPart =
          name === 'qr'
            ? decomposition.R
            : name === 'schur'
              ? decomposition.T
              : name === 'transpose' ||
                  name === 'ctranspose' ||
                  (name === 'expm' && receiverKind === 'sparse')
                ? raw
                : undefined;
        if (receiverPart !== undefined) {
          const owner = (args[0] as object).constructor;
          return mapLinalgResult(raw, (part) =>
            finishLinalgPart(part, part === receiverPart ? owner : undefined)
          );
        }
      }
      return mapLinalgResult(raw, finishLinalgPart);
    };
    copyFunctionSurface(fn, bound);
    flat[name] = bound;
  }
  // These native extensions are instance-only and share the compat error boundary.
  const { fsolve, root } = flat;
  for (const name of ['fsolve', 'newton', 'secant', 'halley', 'ridders', 'fixedPoint']) {
    const solve = flat[name];
    if (typeof solve === 'function') {
      flat[name] = withResidualErrors(
        solve as (...args: unknown[]) => unknown,
        name === 'newton' || name === 'halley'
      );
    }
  }
  if (typeof root === 'function')
    flat.root =
      root === fsolve ? flat.fsolve : withResidualErrors(root as (...args: unknown[]) => unknown);

  // #1799: the functions that can reach a native ParseError, NumericError or
  // DomainError throw the mathjs error instead.
  const errorBoundaryNames = applyMathjsErrorBoundaries(flat);
  // Reserve an inherited slot so wiring the policy extension keeps the instance shape fast.
  flat.evaluateWithOptions = undefined;
  flat.parserWithOptions = undefined;
  const flatKeys = Object.keys(flat).filter(
    (key) => !(INTERNAL_NAMES.has(key) && Object.is(flat[key], functionsNamespace[key]))
  );
  const inheritedKeys = flatKeys.filter((key) => !parityNames.has(key));
  const { levels, perLevel } = createPrototypeLevels(inheritedKeys.length);
  function publishVectorBuilder(
    native: (...args: never[]) => unknown
  ): (...args: unknown[]) => unknown {
    const wrapped = (...args: unknown[]) =>
      ownInstanceVectorMatrix(Reflect.apply(native, undefined, args));
    copyDispatchProperties(wrapped, native);
    return wrapped;
  }
  function ownInstanceVectorMatrix(value: unknown): unknown {
    if (Array.isArray(value) || value === null || typeof value !== 'object') return value;
    const matrix = value as { isMatrix?: boolean; toArray?: () => unknown };
    if (matrix.isMatrix !== true || typeof matrix.toArray !== 'function') return value;
    const dense = instance.DenseMatrix as { prototype: object };
    if (Object.getPrototypeOf(value) === dense.prototype) return value;
    return (instance.matrix as (data: unknown) => unknown)(matrix.toArray());
  }
  const instance = Object.create(levels[0] ?? Object.prototype) as Record<string, unknown>;
  symbolicAlgebraHolder.instance = instance;
  // #1790: the named `simplifyConstant` of mathjs is created before its parser and rejects a string.
  registerNodesOnlySimplifyConstant(
    instance,
    withMathjsErrors(withCompatInstanceSurface(simplifyConstantOfNodes, currentConfig, usesOverlay))
  );
  const constantReaders = compatConstantReaders(
    flat,
    currentConfig,
    localUnits.Unit as typeof instanceSymbols.Unit,
    (name) => originalSurface[name] === functionsNamespace[name],
    instanceBigNumberClass
  );
  const deferInvalidPrecision = !isValidInstancePrecision(currentConfig.precision);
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
  let relational: Record<string, unknown> | undefined;
  const relationalTable = (name: string): unknown => {
    if (!relational) {
      const typed = createRelationalTyped(instance);
      const factories = internalFactories.factory_compatBridge.compatFactoryExports();
      const scope = {
        typed,
        config: currentConfig,
        matrix: instance.matrix,
        BigNumber: instanceBigNumberClass,
        Fraction: instance.Fraction,
        DenseMatrix: instanceMatrixCtors.DenseMatrix,
        SparseMatrix: instanceMatrixCtors.SparseMatrix,
      };
      const equalScalar = factories.createEqualScalar(
        scope as Parameters<typeof factories.createEqualScalar>[0]
      );
      relational = {
        compare: withMathjsErrors(
          factories.createCompare(scope as Parameters<typeof factories.createCompare>[0])
        ),
        equal: withMathjsErrors(
          factories.createEqual({
            ...scope,
            equalScalar,
          } as Parameters<typeof factories.createEqual>[0])
        ),
        equalScalar,
      };
    }
    return relational[name];
  };
  const dispatchNames: ReadonlySet<string> = new Set([
    ...MATHJS_DISPATCH_NAMES.filter((name) => !(LINALG_NAMES as readonly string[]).includes(name)),
    ...RELATIONAL_TYPED_FACTORIES,
  ]);
  let dispatchBundle: Record<string, unknown> | undefined;
  // #1787: the mathjs signature table of a function orders the `expected:` list of its
  // dispatch errors; the bundle is built on the first error that needs it.
  const mathjsTable = (name: string): unknown => {
    dispatchBundle ??= createMathjsDispatchBundle(instance, allFactories, { ...currentConfig });
    return dispatchBundle[name];
  };
  const dispatchResult = (value: unknown) =>
    adoptCompatMatrix(compatDecimalResult(value, instanceBigNumberClass), instanceMatrixCtors);
  const dispatchFunction = (key: string): unknown =>
    createMathjsDispatchFunction(
      key,
      () => (RELATIONAL_TYPED_FACTORIES.has(key) ? relationalTable(key) : mathjsTable(key)),
      {
        decimal: (value) => new instanceBigNumberClass(String(value)),
        result:
          key === 'xgcd'
            ? (result) =>
                ownCompatMatrixResult(dispatchResult(result), instanceMatrixCtors.DenseMatrix)
            : dispatchResult,
        matrix: (value) => promoteToCompatMatrix(value, instanceMatrixCtors),
      },
      instanceConfigScope
    );
  for (const name of dispatchNames) expressionConstants[name] = () => instance[name];

  /** The config-scoped wrapper of a surfaced function, built on first read. */
  const buildConfigWrapper = (key: string, raw: (...args: unknown[]) => unknown) => {
    if (key === 'or' || key === 'xor' || key === 'range' || key === 'rotationMatrix') {
      const run = raw;
      raw = keepSurface(run, (...args: unknown[]) => {
        const value = adoptCompatMatrix(run(...args), instanceMatrixCtors);
        const kind = compatMatrixKind(value);
        return kind === 'dense' && !args.some((arg) => compatMatrixKind(arg) === 'dense')
          ? ownCompatMatrixResult(value, instanceMatrixCtors.DenseMatrix)
          : value;
      });
    }
    const surfaced = isLazySetOperation(raw)
      ? withCompatInstanceSurface(raw, currentConfig, usesOverlay)
      : raw;
    const wrapped = wrapWithInstanceConfig(
      surfaced,
      currentConfig,
      usesOverlay,
      instanceBigNumberClass,
      { name: key, mathjsTable }
    );
    if (key === 'simplify' && originalSurface.simplify === mathFunctions.simplify)
      bindRules(wrapped);
    if (key === 'rotate') {
      return keepSurface(wrapped, (...args: unknown[]) => {
        const value = adoptCompatMatrix(wrapped(...args), instanceMatrixCtors);
        if (compatMatrixKind(value) === 'sparse') {
          return compatMatrixKind(args[0]) === 'sparse'
            ? Object.setPrototypeOf(value as object, Object.getPrototypeOf(args[0]))
            : value;
        }
        return ownCompatMatrixResult(value, instanceMatrixCtors.DenseMatrix);
      });
    }
    return Object.hasOwn(UNARY_NUMBER_FAST_PATH, key)
      ? withNumberFront(
          raw,
          UNARY_NUMBER_FAST_PATH[key as keyof typeof UNARY_NUMBER_FAST_PATH],
          wrapped
        )
      : wrapped;
  };
  const scopedMatrixDependency = (key: string, raw: (...args: unknown[]) => unknown) => {
    if (key === 'diff' && raw === mathFunctions.diff) {
      return allFactories.createDiff({
        typed: internalFactories.factory_compatBridge.createCompatTyped(),
        matrix: scopedMatrix,
        subtract: (...args: unknown[]) =>
          (instance.subtract as (...values: unknown[]) => unknown)(...args),
        number: mathFunctions.number,
      });
    }
    if (key === 'sort' && raw === mathFunctions.sort) {
      return allFactories.createSort({
        typed: internalFactories.factory_compatBridge.createCompatTyped(),
        matrix: scopedMatrix,
        compare: mathFunctions.compare,
        compareNatural: mathFunctions.compareNatural,
      });
    }
    return raw;
  };
  const buildWrapper = (key: string, raw: (...args: unknown[]) => unknown): unknown =>
    dispatchNames.has(key)
      ? dispatchFunction(key)
      : isLazySetOperation(raw)
        ? deferSetFunction(() => buildConfigWrapper(key, raw))
        : buildConfigWrapper(
            key,
            key === 'polynomialRoot'
              ? allFactories.createPolynomialRoot(instance)
              : scopedMatrixDependency(key, raw)
          );
  const NUMERIC_PREDICATE_KEYS = new Set([
    'isBounded',
    'isFinite',
    'isInteger',
    'isNaN',
    'isNegative',
    'isNumeric',
    'isPositive',
    'isPrime',
    'isZero',
  ]);
  const CORE_DATA_KEYS = new Set([
    'config',
    'create',
    'factory',
    'ArgumentsError',
    'DimensionError',
    'IndexError',
  ]);
  const isTypeCheck = (key: string): boolean =>
    key.startsWith('is') && !NUMERIC_PREDICATE_KEYS.has(key);
  const isLazy = (key: string, value: unknown): value is (...args: unknown[]) => unknown =>
    typeof value === 'function' && !CORE_DATA_KEYS.has(key) && !isTypeCheck(key);

  inheritedKeys.forEach((key, index) => {
    const value = flat[key];
    const level = levels[Math.floor(index / perLevel)] as Record<string, unknown>;
    definePrototypeAccessor(
      level,
      key,
      Object.hasOwn(allFactories, key)
        ? () => allFactories[key as keyof typeof allFactories]
        : isLazy(key, value)
          ? () =>
              SELF_SCOPED_FUNCTION_KEYS.has(key)
                ? value
                : buildWrapper(key, value as (...args: unknown[]) => unknown)
          : () => value,
      instance
    );
  });

  let registerParser: (() => void) | undefined;
  for (const key of flatKeys) {
    if (!parityNames.has(key)) continue;
    if (key === 'true' || key === 'false' || key === 'null' || key === 'version') {
      defineInstanceConstant(instance, key, flat[key]);
      continue;
    }
    const readConstant = Object.hasOwn(constantReaders, key) ? constantReaders[key] : undefined;
    if (readConstant) {
      const initial = deferInvalidPrecision ? flat[key] : readConstant();
      defineInstanceConstant(instance, key, initial);
      if (key !== 'Infinity' && key !== 'NaN') expressionConstants[key] = () => instance[key];
      continue;
    }
    const value = flat[key];
    const waitsForParser = parserDependents.has(key);
    if (!waitsForParser && !isLazy(key, value)) {
      if (CORE_DATA_KEYS.has(key) || isTypeCheck(key)) {
        if (isTypeCheck(key) && typeof value === 'function' && value.name !== key) {
          setFunctionMetadata(value, 'name', key);
        }
        Object.defineProperty(instance, key, {
          value,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      } else {
        defineInstanceConstant(instance, key, value);
      }
      continue;
    }
    // Lazy + memoized own key: keep a permanent enumerable configurable accessor
    // matching MathJS 15.3.0's `lazy()` descriptor shape before and after first access.
    const raw = value;
    let cached: unknown;
    let initialized = false;
    Object.defineProperty(instance, key, {
      enumerable: true,
      configurable: true,
      get() {
        if (waitsForParser) registerParser?.();
        if (!initialized) {
          cached =
            !isLazy(key, raw) || SELF_SCOPED_FUNCTION_KEYS.has(key) ? raw : buildWrapper(key, raw);
          initialized = true;
        }
        return cached;
      },
      set(v: unknown) {
        // A frozen instance is read-only, as for a data property.
        if (Object.isFrozen(instance)) {
          throw new TypeError(`Cannot assign to read only property '${key}' of object`);
        }
        if (this !== instance) {
          Object.defineProperty(this, key, {
            value: v,
            writable: true,
            enumerable: true,
            configurable: true,
          });
          return;
        }
        cached = v;
        initialized = true;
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
  instance.Matrix = instanceMatrix;
  instance.DenseMatrix = instanceMatrixCtors.DenseMatrix;
  instance.SparseMatrix = instanceMatrixCtors.SparseMatrix;
  instance.ImmutableDenseMatrix = instanceMatrixCtors.ImmutableDenseMatrix;
  instance.FibonacciHeap = compatMatrixConstructors.FibonacciHeap;
  const canonicalI = new CompatComplexBase(0, 1);
  instance.i = canonicalI;
  instance.Complex = instanceSymbols.Complex;
  instance.ResultSet = resultSetOwner ?? allFactories.createResultSet({});
  flat.i = canonicalI;
  if (!Object.hasOwn(instance, 'typed')) {
    defineInstanceConstant(instance, 'typed', undefined);
  }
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
    ),
    constantOwners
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

  // Unit uses a local native prototype and a config-aware public constructor.
  const Unit = instance.Unit as typeof localUnits.Unit & { prototype: object };
  Unit.prototype.constructor = Unit;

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

  const parse = instance.parse as (value: unknown) => unknown;
  const parseTyped = instance.typed as ReturnType<
    typeof internalFactories.factory_compatBridge.createCompatTyped
  >;
  // Keep setup independent of Decimal when the initial config cannot initialize it.
  // These public properties resolve again after a successful precision update.
  if (deferInvalidPrecision) {
    const affected = factoryDependents('BigNumber');
    if (affected.has('mapSlices')) affected.add('apply');

    for (const key of affected) {
      const descriptor = Object.getOwnPropertyDescriptor(instance, key);
      if (!descriptor) continue;
      const readConstant = Object.hasOwn(constantReaders, key) ? constantReaders[key] : undefined;
      Object.defineProperty(instance, key, {
        enumerable: descriptor.enumerable,
        configurable: descriptor.configurable,
        get() {
          void instanceBigNumberClass.precision;
          if (readConstant) return readConstant();
          return descriptor.get ? descriptor.get.call(this) : descriptor.value;
        },
        set(value: unknown) {
          if (descriptor.set) {
            descriptor.set.call(this, value);
            return;
          }
          if (Object.isFrozen(instance)) {
            throw new TypeError(`Cannot assign to read only property '${key}' of object`);
          }
          Object.defineProperty(instance, key, { ...descriptor, value });
        },
      });
    }
  }

  // Enable registration after wiring has finished reading the instance's parser.
  registerParser = () => {
    parseTyped.addConversion({ from: 'string', to: 'Node', convert: parse });
    registerParser = undefined;
  };

  return instance as unknown as MathInstance;
}

/** Built-in constant factories that MathJS reinstalls on configuration events. */
const constantFactories = {
  e: allFactories.createE,
  pi: allFactories.createPi,
  phi: allFactories.createPhi,
  tau: allFactories.createTau,
  LN2: allFactories.createLN2,
  LN10: allFactories.createLN10,
  LOG2E: allFactories.createLOG2E,
  LOG10E: allFactories.createLOG10E,
  SQRT1_2: allFactories.createSQRT1_2,
  SQRT2: allFactories.createSQRT2,
  NaN: allFactories.createNaN,
  Infinity: allFactories.createInfinity,
  i: allFactories.createI,
};

function defineInstanceConstant(
  instance: Record<string, unknown>,
  key: string,
  initial: unknown
): void {
  let value = initial;
  Object.defineProperty(instance, key, {
    enumerable: true,
    configurable: true,
    get() {
      return value;
    },
    set(this: object, next: unknown) {
      if (this !== instance) {
        Object.defineProperty(this, key, {
          value: next,
          enumerable: true,
          writable: true,
          configurable: true,
        });
      } else {
        if (Object.isFrozen(instance))
          throw new TypeError(`Cannot assign to read only property '${key}' of object`);
        value = next;
      }
    },
  });
}

/** Resolve the public factories that transitively initialize a dependency. */
function factoryDependents(dependency: string): Set<string> {
  const affected = new Set([dependency]);
  for (let previousSize = 0; affected.size !== previousSize;) {
    previousSize = affected.size;
    for (const factory of Object.values(allFactories)) {
      if (
        factory.dependencies.some((dependency) =>
          affected.has(dependency.replace(/^\?/, '').split('.')[0])
        )
      ) {
        affected.add(factory.fn);
      }
    }
  }
  return affected;
}

const parserDependents = /* #__PURE__ */ factoryDependents('parse');

/**
 * All available factory functions
 *
 * Use with `create(all)` to get a fully-featured math instance.
 */
export { all };

/** Construct the module default compatibility instance. */
export function createDefaultCompatInstance(): MathInstance {
  return createCompatInstance(all, defaultInstanceConfig, true);
}
