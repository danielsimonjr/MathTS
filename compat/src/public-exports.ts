import { withMatrixConstructorSignatures } from './matrix/compat-matrix-factory.js';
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
import { setFunctionMetadata } from './function-metadata.js';
import {
  namedDenseMatrix,
  namedMatrixOwners,
  namedSparseMatrix,
  namedSparseTolerance,
} from './factories/named-matrix-constructors.js';
import { compatTo } from './units/compat-unit-conversion.js';
import {
  namedCompatMatrixFromColumns,
  namedCompatMatrixFromRows,
} from './matrix/named-matrix-builders.js';
import { lazyDefaultObject } from './instance/lazy-default-object.js';
import { matrix as baseMatrix, sparse as baseSparse } from './factories/shims.js';
import { isFraction as isCoreFraction } from '@danielsimonjr/mathts-core';
import {
  isMathjsFraction,
  mathjsFractionClass,
  type MathjsFraction,
} from './fraction/fraction-class.js';
import { withNamedTypedErrors } from './errors/error-mapping.js';
import { compatMathjsSolveODE } from './parity/parity-g05.js';
import {
  Chain,
  chain,
  compile,
  config,
  evaluate,
  evaluateWithOptions,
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
  zeta as namedZeta,
} from './factories/named-instance-exports.js';
import { namedRange } from './factories/named-dispatch-exports.js';
import { withSparseFactoryTolerance } from './matrix/compat-sparse-construction.js';
import { compatArgDefault, createDefaultCompatInstance } from './instance/instance-core.js';
export { all, type MathInstance, type MathJsInstance } from './instance/instance-core.js';
export type { MathJSConfig, MathJSConfig as ConfigOptions } from './types/config-types.js';
export type {
  CreateUnitOptions,
  Distribution,
  MathJSFactoryDependencies as FactoryDependencies,
  FactoryFunction,
  FactoryFunctionMap,
  FormatOptions,
  FractionDefinition,
  MathJSON,
  UnitComponent,
} from './types/config-types.js';
/** Factory surface matching mathjs's `create` and `factory` helpers. */
export interface MathJsFactory {
  create: (
    factories: import('./types/config-types.js').FactoryFunctionMap,
    config?: import('./types/config-types.js').MathJSConfig
  ) => import('./instance/instance-core.js').MathJsInstance;
  factory: <T, TDeps extends readonly import('./instance/instance-core.js').MathJsFunctionName[]>(
    name: string,
    dependencies: TDeps,
    create: (
      injected: Pick<
        import('./instance/instance-core.js').MathJsInstance,
        Extract<import('./instance/instance-core.js').MathJsFunctionName, TDeps[number]>
      >
    ) => T,
    meta?: import('@danielsimonjr/mathts-core/internal').FactoryMeta
  ) => import('./types/config-types.js').FactoryFunction<T>;
}
/** Same instance type as {@link MathJsInstance}. Kept as an alias so augmentation stays on the interface. */
export type { MathJsInstance as MathJsStatic } from './instance/instance-core.js';
/** Fluent chain returned by `chain()`. */
export type { MathJsChain } from './types/chain-types.js';
export type {
  BaseUnitDef as BaseUnit,
  CreateUnitDefObject as UnitDefinition,
  UnitConstructor as UnitStatic,
  UnitSystemName,
} from '@danielsimonjr/mathts-core/internal';
export type { ImportObject, ImportOptions, SimplifyOptions } from '@danielsimonjr/mathts-functions';
export type { ParseOptions } from '@danielsimonjr/mathts-expression';
/** Constructor type of the native expression `Node` class. */
export type NodeCtor = typeof import('@danielsimonjr/mathts-expression').Node;
/** Constructor type of the named compat `Matrix` value. */
export type MatrixCtor = typeof import('./instance/instance-symbols.js').Matrix;
/** Constructor type of the native `Unit` class. */
export type UnitCtor = typeof import('@danielsimonjr/mathts-core').Unit;

// =============================================================================
// Re-exports for direct use
// =============================================================================
// The definitions live in named-instance-exports.ts: this file is where every
// parallel PR used to add a wrapper or a re-export, so it stayed the conflict
// hotspot. Add a new wrapper group as its own file and re-export it here, or
// extend the matching group file.

export { Chain, chain, compile, config, evaluate, evaluateWithOptions, parse, parser };
export {
  namedCompileExpr as compileExpr,
  parserWithOptions,
} from './factories/named-instance-exports.js';

export { pickRandom, random, randomInt };

export {
  namedBin as bin,
  namedOct as oct,
  namedHex as hex,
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
  namedHelpClass as Help,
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
  reviver,
} from './factories/named-instance-exports.js';

export {
  namedIdentity as identity,
  namedLyap as lyap,
  namedOnes as ones,
  namedPinv as pinv,
  namedZeros as zeros,
} from './factories/named-dispatch-exports.js';

export { compatReplacer as replacer } from './serialization/serialization.js';
const namedSolveODE = /* #__PURE__ */ setFunctionMetadata(
  /* #__PURE__ */ withNamedTypedErrors(compatMathjsSolveODE),
  'length',
  2
);
export { namedSolveODE as solveODE };

// #1791 / #1843: the mathjs 15.3.0 linear algebra (see linear-algebra/scope.ts). The explicit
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
} from './linear-algebra/named.js';

export {
  namedDistance as distance,
  namedIntersect as intersect,
} from './geometry/named-geometry-exports.js';

export { namedFormat as format } from './factories/named-dispatch-exports.js';
export { namedConcat as concat } from './factories/named-dispatch-exports.js';
export * from './factories/named-symbols.js';
export * from './factories/native-factory-exports.js';
export * from './factories/constant-factory-exports.js';
export { namedDiag as diag } from './factories/named-dispatch-exports.js';
export {
  namedCompareNatural as compareNatural,
  namedCount as count,
  namedErf as erf,
  namedNumber as number,
  namedNumeric as numeric,
} from './factories/named-dispatch-exports.js';
export * from './units/named-physical-constants.generated.js';

// Mathematical functions shared with the functions package: one name per line, in
// sorted order, in function-reexports.ts so parallel additions don't conflict.
export { compatFlatten as flatten } from './matrix/compat-flatten.js';
export {
  namedBellNumbers as bellNumbers,
  namedMultinomial as multinomial,
  namedBernoulli as bernoulli,
  namedCatalan as catalan,
  namedComposition as composition,
  namedStirlingS2 as stirlingS2,
} from './factories/named-dispatch-exports.js';
export {
  namedDiff as diff,
  namedFilter as filter,
  namedForEach as forEach,
  namedMap as map,
  namedMapSlices as mapSlices,
  namedMatrixFromFunction as matrixFromFunction,
  namedSort as sort,
  namedSqueeze as squeeze,
} from './factories/named-dispatch-exports.js';
export * from './factories/function-reexports.js';
export {
  namedPolynomialRoot as polynomialRoot,
  namedReshape as reshape,
} from './factories/named-dispatch-exports.js';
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
  namedQuantileSeq as quantileSeq,
  namedStd as std,
  namedSum as sum,
  namedVariance as variance,
} from './factories/named-dispatch-exports.js';

// #1799: the named functions that can reach a native ParseError, NumericError
// or DomainError, wrapped so that they throw the mathjs error.
export * from './errors/error-boundary-exports.js';

// #1790, #1846: the named symbolic functions are the members of the default instance.
export * from './expression/symbolic-algebra-exports.js';

// G02 (#1550, #1583, #1588): the named mathjs-shaped adapters shadow the native
// re-exports above (an explicit export wins over a star export).
export { compatArgDefault as arg };
export {
  namedAtan2 as atan2,
  namedBigint as bigint,
  namedBoolean as boolean,
} from './factories/named-dispatch-exports.js';

// These four names are also star-exported by ./shims.js (the G03 sign-predicate
// wrappers). The explicit re-export keeps the functions implementation winning,
// exactly as the previous explicit block in this file did.
export { isInteger, isNegative, isPositive, isPrime, isZero } from './factories/shims.js';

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
} from './factories/named-dispatch-exports.js';

export {
  namedUnit as unit,
  namedCreateUnit as createUnit,
} from './factories/named-dispatch-exports.js';

// Re-export all shims for direct import
export {
  namedAnd as and,
  namedNot as not,
  namedNullish as nullish,
  namedOr as or,
  namedXor as xor,
} from './factories/named-dispatch-exports.js';
export * from './factories/shims.js';
export { isComplex_ as isComplex } from './factories/shims.js';
export { shims } from './factories/shims-namespace.js';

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

type CompatDenseMatrix = import('@danielsimonjr/mathts-matrix').DenseMatrix;
const CompatDenseMatrix = namedDenseMatrix;
export { CompatDenseMatrix as DenseMatrix };
type CompatSparseMatrix = import('@danielsimonjr/mathts-matrix').SparseMatrix;

const CompatSparseMatrix = namedSparseMatrix;
export { CompatSparseMatrix as SparseMatrix };
const namedSparse = /* #__PURE__ */ withSparseFactoryTolerance(
  baseSparse,
  namedSparseTolerance,
  false,
  namedMatrixOwners
);
const namedMatrix = /* #__PURE__ */ withMatrixConstructorSignatures(
  /* #__PURE__ */ withSparseFactoryTolerance(
    /* #__PURE__ */ withNamedTypedErrors(baseMatrix),
    namedSparseTolerance,
    true,
    namedMatrixOwners
  )
);
export { namedSparse as sparse, namedMatrix as matrix };

// Re-export parallel utilities
export { computePool } from '@danielsimonjr/mathts-parallel';

const defaultMathInstance = /* #__PURE__ */ lazyDefaultObject(createDefaultCompatInstance);
export default defaultMathInstance;

export { compatTo as to };
