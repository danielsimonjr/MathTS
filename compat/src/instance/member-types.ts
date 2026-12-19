import type { CompatMean, CompatMedian, CompatMode } from '../types/compat-statistics-types.js';
import type {
  CompatDerivative,
  CompatNodeClone,
  CompatParse,
  CompatResolve,
} from '../types/expression-types.js';
import type { CompatUnitFunction } from '../types/compat-unit-function-type.js';
import type {
  CompatVectorMap,
  CompatVectorFilter,
  CompatVectorForEach,
} from '../types/compat-vector-callback-types.js';
import type { CompatConcat } from '../types/compat-concat-types.js';
import type {
  namedCompatMatrixFromColumns,
  namedCompatMatrixFromRows,
} from '../matrix/named-matrix-builders.js';
import type { instanceSymbols } from './instance-symbols.js';
import type * as Arithmetic from '../types/compat-arithmetic-types.js';
import type { PublicSin } from '@danielsimonjr/mathts-functions';
import type { MathJsRuntimeName } from '../parity/parity-names.generated.js';
import type { CompatInternalName } from './internal-names.generated.js';
import type { createChain } from './chain-create.js';
import type { CompatConstantName } from './instance-constants.js';
import type { BigNumber as ConfiguredBigNumber } from '@danielsimonjr/mathts-core';
import type {
  CompatCompileWithOptions,
  CompatEvaluateOptions,
  CompatEvaluateWithOptions,
  CompatExpressionLayers,
  WiredCompatInstance,
} from './instance-api.js';
import type { namedCompatNthRoots } from '../complex/complex-results.js';
import type * as mathFunctions from '@danielsimonjr/mathts-functions';
import type * as internalFactories from '@danielsimonjr/mathts-functions/internal/factories';
import type {
  compareText as namedCompareText,
  equalText as namedEqualText,
  lgamma as namedLgamma,
  toBest as namedToBest,
} from './instance-shared-overrides.js';
import type { NamedXgcd } from './instance-shared-overrides.js';
import type { MathJSConfig } from '../types/config-types.js';
import type * as baseShims from '../factories/shims.js';
import type { CompatFactoryInput } from '../types/compat-types.js';

/** Input to the create method of an existing instance. */
export type CompatInstanceCreateInput = CompatFactoryInput | Partial<MathJSConfig>;

type Matrix = import('./instance-symbols.js').Matrix;
// Recognize a simple function definition only. Quoted text, nested
// expressions and statement blocks must keep the general evaluation type.
type LettersOnly<S extends string> = S extends `${infer C}${infer Rest}`
  ? Uppercase<C> extends Lowercase<C>
    ? false
    : LettersOnly<Rest>
  : S extends ''
    ? true
    : false;
type FunctionDefinition<S extends string> = S extends `${string}${';' | '\n' | '\r'}${string}`
  ? never
  : S extends `${infer Name}(${infer Args}) = ${string}`
    ? Name extends ''
      ? never
      : LettersOnly<Name> extends true
        ? Args extends `${string}${'(' | ')'}${string}`
          ? never
          : S
        : never
    : never;
type FunctionAssignment = <const S extends string>(
  expression: S & FunctionDefinition<S>,
  scope?: import('../types/expression-types.js').MathScope
) => (...args: unknown[]) => unknown;

// A nonempty row literal proves rank two at construction. A general
// Matrix may be a vector, so its axis-zero reduction can still be scalar.
type RowMatrix<T> = import('../types/collection-types.js').CollectionMatrix<T> & {
  size(): [number, number];
};
type RowMatrixFactory = <T extends number>(rows: [T[], ...T[][]]) => RowMatrix<T>;
type RowReduction = (
  data: RowMatrix<number>,
  axis: number
) => import('./instance-symbols.js').Matrix<number>;

type PublicTypes = {
  BigNumber: import('../bignumber/bignumber.js').BigNumber;
  Fraction: import('../fraction/fraction-class.js').mathjsFractionClass;
  Unit: import('@danielsimonjr/mathts-core').UnitInstance;
  Matrix: Matrix;
  DenseMatrix: Matrix;
  SparseMatrix: Matrix;
  Chain: ReturnType<ReturnType<typeof createChain>['chain']>;
  ConstantNode: import('../types/expression-types.js').CompatConstantNode<number>;
  OperatorNode: import('../types/expression-types.js').CompatOperatorNode<
    import('../types/expression-types.js').OperatorNodeOp,
    import('../types/expression-types.js').OperatorNodeFn,
    import('../types/expression-types.js').MathNode[]
  >;
  RelationalNode: import('../types/expression-types.js').CompatRelationalNode;
};
type PublicGuards = {
  [K in keyof PublicTypes as `is${K}`]: (value: unknown) => value is PublicTypes[K];
};

/** MathTS instance with mathjs-compatible API. */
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
  evaluate: FunctionAssignment & WiredCompatInstance['evaluate'];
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
  matrix: RowMatrixFactory & typeof baseShims.matrix;
  diag: ((value: Matrix) => Matrix) & typeof mathFunctions.diag;
  sparse: ((data: number[]) => Matrix) & typeof baseShims.sparse;

  // Arithmetic
  add: Arithmetic.InstanceAdd;
  subtract: Arithmetic.CompatSubtract;
  multiply: Arithmetic.InstanceMultiply;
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
  abs: ((value: Matrix) => Matrix) & Arithmetic.CompatAbs;
  log10: ((value: Matrix) => Matrix) & typeof mathFunctions.log10;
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
  sum: RowReduction & typeof baseShims.sum;
  mean: RowReduction & CompatMean;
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
  ones: ((size: [number, number]) => number[][]) & typeof baseShims.ones;
  size: typeof mathFunctions.size;

  // Type checking
  isComplex: typeof baseShims.isComplex_;
  isNumber: typeof baseShims.isNumber_;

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
type MathInstanceMembers = PublicGuards &
  Omit<
    typeof mathFunctions,
    | keyof PublicGuards
    | keyof MathInstanceOverrides
    | keyof typeof instanceSymbols
    | CompatInternalName
    | CompatConstantName
  > &
  Omit<MathInstanceOverrides, CompatConstantName> &
  Omit<typeof instanceSymbols, CompatConstantName | keyof PublicGuards> &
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
