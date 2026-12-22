/**
 * Activated mathjs leaf factory functions.
 *
 * Each factory is imported, called with the shared scope, and the resulting
 * typed function is re-exported for direct use.
 *
 * Functions that already exist in typed/ are not re-exported here to avoid
 * conflicts with the active typed implementations.
 */
// Keep these modules in activation order. Each tier reads the scope left by its predecessors.
export {
  addScalar,
  multiplyScalar,
  subtractScalar,
  filter,
  flatten,
  forEach,
  getMatrixDataType,
  map,
  size,
  squeeze,
  erf,
  acoth,
  acsch,
  asech,
  coth,
  csch,
  sech,
  toBest,
  clone,
  isBounded,
  isNaN,
  isNegative,
  isNumeric,
  isPositive,
  numeric,
  typeOf,
  factory_abs,
  factory_cube,
  factory_exp,
  factory_expm1,
  factory_log10,
  factory_log2,
  factory_sign,
  factory_sqrt,
  factory_square,
  factory_unaryMinus,
  factory_acos,
  factory_acosh,
  factory_acot,
  factory_acsc,
  factory_asec,
  factory_asin,
  factory_asinh,
  factory_atan,
  factory_atanh,
  factory_cos,
  factory_cosh,
  factory_cot,
  factory_csc,
  factory_sec,
  factory_sin,
  factory_sinh,
  factory_tan,
  factory_tanh,
} from './tiers/tier-01.js';
export {
  parseNumberWithConfig,
  divideScalar,
  mode,
  prod,
  hasNumericValue,
  isFinite,
  isZero,
  factory_unaryPlus,
  factory_dot,
} from './tiers/tier-02.js';
export {
  factory_transpose,
  factory_ctranspose,
  identity,
  zeros,
  ones,
  diag,
  kron,
  matrixFromFunction,
  matrixFromColumns,
  matrixFromRows,
  count,
  trace,
  det,
  reshape,
} from './tiers/tier-03.js';
export {
  factory_equal,
  isInteger,
  concat,
  mapSlices,
  resize,
  subset,
  inv,
  factory_cbrt,
  nthRoots,
  factory_round,
  factory_xgcd,
  factory_log,
  zpk2tf,
  factory_sum,
  csCounts,
  csSymperm,
  csAmd,
  csSqr,
  lsolve,
  lsolveAll,
  usolve,
  usolveAll,
} from './tiers/tier-04.js';
export {
  factory_compare,
  factory_larger,
  factory_largerEq,
  factory_smaller,
  factory_smallerEq,
  dotDivide,
  dotMultiply,
  factory_gcd,
  factory_lcm,
  factory_log1p,
  factory_mod,
  factory_nthRoot,
  factory_ceil,
  factory_floor,
  factory_atan2,
  to,
} from './tiers/tier-05.js';
export {
  dotPow,
  factory_fix,
  partitionSelect,
  qr,
  range,
  distance,
  gamma,
  factory_max,
  factory_min,
  factory_hypot,
} from './tiers/tier-06.js';
export { sort } from './tiers/tier-07.js';
import './tiers/tier-08.js';
import './tiers/tier-09.js';
import './tiers/tier-10.js';
export {
  nodeOperations,
  leafCount,
  resolve,
  simplifyConstant,
  substitute,
  simplifyUtil,
  splitUnit,
  fft,
  Chain,
} from './tiers/tier-11.js';
export {
  factory_cumsum,
  factory_pow,
  factory_subtract,
  factory_divide,
  ifft,
  chain,
  factory_createUnit,
  unit,
} from './tiers/tier-12.js';
export {
  FibonacciHeap,
  ImmutableDenseMatrix,
  Spa,
  column,
  row,
  cross,
  diff,
  sqrtm,
  lup,
  slu,
  csChol,
  csLu,
  csSpsolve,
  intersect,
  factory_mean,
  median,
  factory_variance,
  quantileSeq,
  kldivergence,
  freqz,
  simplifyCore,
  polynomialRoot,
  solveODE,
  zeta,
  indexFn,
} from './tiers/tier-13.js';
// Tier 14 calls createScalarNodeBridge after simplify is available.
export {
  eigs,
  lusolve,
  corr,
  mad,
  factory_std,
  simplify,
  scalarToNode,
  nodeToScalar,
  simplifyScalar,
  scalarToTex,
  type MathNode,
  type StringOptions,
  type SimplifyOptions,
} from './tiers/tier-14.js';
export { derivative, factory_norm, rationalize, symbolicEqual } from './tiers/tier-15.js';
export { rotationMatrix, schur } from './tiers/tier-16.js';
export { rotate, sylvester } from './tiers/tier-17.js';
export { lyap } from './tiers/tier-18.js';
export {
  speedOfLight,
  gravitationConstant,
  planckConstant,
  reducedPlanckConstant,
  magneticConstant,
  electricConstant,
  vacuumImpedance,
  coulomb,
  coulombConstant,
  elementaryCharge,
  bohrMagneton,
  conductanceQuantum,
  inverseConductanceQuantum,
  magneticFluxQuantum,
  nuclearMagneton,
  klitzing,
  josephson,
  faraday,
  fineStructure,
  boltzmann,
  gasConstant,
  molarVolume,
  molarMass,
  molarMassC12,
  molarPlanckConstant,
  avogadro,
  loschmidt,
  sackurTetrode,
  stefanBoltzmann,
  firstRadiation,
  spectralRadiance,
  secondRadiation,
  wienDisplacement,
  electronMass,
  protonMass,
  neutronMass,
  deuteronMass,
  atomicMass,
  bohrRadius,
  classicalElectronRadius,
  gravity,
  planckLength,
  planckMass,
  planckTime,
  planckCharge,
  planckTemperature,
  hartreeEnergy,
  quantumOfCirculation,
  rydberg,
  thomsonCrossSection,
  weakMixingAngle,
  efimovFactor,
  fermiCoupling,
} from './tiers/tier-19.js';
export {
  complex,
  fraction,
  bignumber,
  matrix,
  sparse,
  number,
  type StringResult,
  string,
  boolean,
  bigint,
} from './conversions.js';
export { cumsum, ctranspose, createUnit, apply, index } from './aliases.js';
import './expression-transforms.js';
import {
  createAccessorNode,
  ArgumentsError,
  createArrayNode,
  createAssignmentNode,
  createBlockNode,
  createConditionalNode,
  createConstantNode,
  BridgeDenseMatrix,
  createFibonacciHeapClass,
  createFunctionAssignmentNode,
  createFunctionNode,
  createImmutableDenseMatrixClass,
  createIndexClass,
  createIndexNode,
  createNode,
  createObjectNode,
  createOperatorNode,
  createParenthesisNode,
  createRangeNode,
  createRelationalNode,
  createResultSet,
  createSpaClass,
  BridgeSparseMatrix,
  createSymbolNode,
  createUnitClass,
  createCompatUnitClass,
  factoryScope,
  createRandom,
  createRandomInt,
  createPickRandom,
  coreTyped,
  createMathTSTyped,
  registerCompatFactoryTypes,
  createScopeMap,
  isFactory,
  bindFactoryCreator,
  attachEmitter,
  runWithConfig,
  type FactoriesInput,
  type FactoryFunction,
  factory,
  createMapTransform,
  createMap,
  createFilterTransform,
  createFilter,
  createForEachTransform,
  createForEach,
  createMinTransform,
  createMin,
  createMaxTransform,
  createMax,
  createSumTransform,
  createCompatBridgeSum,
  createCumSumTransform,
  createCumSum,
  createMapSlicesTransform,
  createCompatMapSlices,
  createMeanTransform,
  createOrTransform,
  createOr,
  createBitOrTransform,
  createBitOr,
  createNullishTransform,
  createNullish,
  createColumnTransform,
  createColumn,
  createRowTransform,
  createRow,
  createConcatTransform,
  createConcat,
  createAndTransform,
  createAnd,
  createBitAndTransform,
  createBitAnd,
  createDiffTransform,
  createDiff,
  createSubsetTransform,
  createSubset,
  createPrintTransform,
  createPrint,
  createRangeTransform,
  createRange,
  createSolveODE,
  type TypedBuilder,
  typedPermutations,
  DimensionError,
  createSqrtm,
  createSqrtmForCompat,
  createMedian,
  createMad,
  createVariance,
  createStd,
  createQuantileSeq,
  createVarianceTransform,
  createStdTransform,
  createQuantileSeqTransform,
  createEigs,
  createSchurForCompat,
  createZeta,
  createLgamma,
  notSquareError,
  checks,
  createMatrixFromRows,
  createMatrixFromColumns,
  createAcos,
  createAcosh,
  createAcot,
  createAcoth,
  createAcsc,
  createAcsch,
  createAsec,
  createAsech,
  createAsin,
  createAsinh,
  createAtan,
  createAtanh,
  createCos,
  createCosh,
  createCot,
  createCoth,
  createCsc,
  createCsch,
  createSec,
  createSech,
  createSin,
  createSinh,
  createTan,
  createTanh,
  createAbs,
  createAddScalar,
  createArg,
  createBitNot,
  createClone,
  createConj,
  createCube,
  createEqualScalar,
  createErf,
  createExp,
  createExpm1,
  createIm,
  createIsBounded,
  createIsNaN,
  createIsNegative,
  createIsNumeric,
  createIsPositive,
  createIsPrime,
  createLog10,
  createLog2,
  createMultiplyScalar,
  createNot,
  createRe,
  createSquare,
  createSubtractScalar,
  createSqrt,
  createCompatUnaryMinus,
  createFormat,
  createIndexTransform,
  createFlatten,
  createSize,
  createSqueeze,
  createGetMatrixDataType,
  createTypeOf,
  createSelectedMatrix,
  createEqual,
  createIsInteger,
  createAtan2,
  createBitXor,
  createCompare,
  createCompareText,
  createDeepEqual,
  createDot,
  createDotMultiply,
  createHasNumericValue,
  createIsFinite,
  createIsZero,
  createLcm,
  createLargerEq,
  createSmallerEq,
  createUnequal,
  createXor,
  createSelectedAdd,
  createCompatSubtract,
  createDiag,
  createIdentity,
  createOnes,
  createReshape,
  createCompatResize,
  createTranspose,
  createZeros,
  createBin,
  createHex,
  createOct,
  createCbrt,
  createCompareNatural,
  createCtranspose,
  createEqualText,
  createKron,
  createLeftShift,
  createNthRoot,
  createPartitionSelect,
  createRightArithShift,
  createSelectedRightLogShift,
  createRound,
  createTrace,
  createCompatMode,
  createCeil,
  createFloor,
  createGcd,
  createMod,
  createMatrixFromFunction,
  createSetSize,
  createSort,
  createChain,
  createChainClass,
  createNumeric,
  createDivideScalar,
  createFix,
  createLarger,
  createSign,
  createSmaller,
  createUnaryPlus,
  createDotDivide,
  createHypot,
  createLog,
  createNthRoots,
  createDistance,
  createLsolve,
  createUsolve,
  createLsolveAll,
  createUsolveAll,
  createLog1p,
  createBernoulli,
  createIndexFn,
  createSetDifference,
  createSetIntersect,
  createSetDistinct,
  createSetCartesian,
  createSetIsSubset,
  createSetMultiplicity,
  createSetPowerset,
  createQrForCompat,
  createLup,
  createSetSymDifference,
  createCompatProd,
  createCount,
  createSelectedMultiply,
  createDet,
  createInv,
  createPow,
  createCross,
  createDotPow,
  createSlu,
  createUnitFunction,
  createCreateUnit,
  compatCreateAtomicMass,
  compatCreateAvogadro,
  compatCreateBohrMagneton,
  compatCreateBohrRadius,
  compatCreateBoltzmann,
  compatCreateClassicalElectronRadius,
  compatCreateConductanceQuantum,
  compatCreateCoulomb,
  compatCreateCoulombConstant,
  compatCreateDeuteronMass,
  compatCreateEfimovFactor,
  compatCreateElectricConstant,
  compatCreateElectronMass,
  compatCreateElementaryCharge,
  compatCreateFaraday,
  compatCreateFermiCoupling,
  compatCreateFineStructure,
  compatCreateFirstRadiation,
  compatCreateGasConstant,
  compatCreateGravitationConstant,
  compatCreateGravity,
  compatCreateHartreeEnergy,
  compatCreateInverseConductanceQuantum,
  compatCreateKlitzing,
  compatCreateLoschmidt,
  compatCreateMagneticConstant,
  compatCreateMagneticFluxQuantum,
  compatCreateMolarMass,
  compatCreateMolarMassC12,
  compatCreateMolarPlanckConstant,
  compatCreateMolarVolume,
  compatCreateNeutronMass,
  compatCreateNuclearMagneton,
  compatCreatePlanckCharge,
  compatCreatePlanckConstant,
  compatCreatePlanckLength,
  compatCreatePlanckMass,
  compatCreatePlanckTemperature,
  compatCreatePlanckTime,
  compatCreateProtonMass,
  compatCreateQuantumOfCirculation,
  compatCreateReducedPlanckConstant,
  compatCreateRydberg,
  compatCreateSackurTetrode,
  compatCreateSecondRadiation,
  compatCreateSpeedOfLight,
  compatCreateStefanBoltzmann,
  compatCreateThomsonCrossSection,
  compatCreateVacuumImpedance,
  compatCreateWeakMixingAngle,
  compatCreateWienDisplacement,
  createLeafCount,
  createPinv,
  createZpk2tf,
  createTo,
  createToBest,
  createSplitUnit,
  createSelectedSparse,
  createSelectedIntersect,
  createResolve,
  createSetUnion,
  createSelectedDivide,
  createPolynomialRoot,
  createLyap,
  createSylvester,
  createRotate,
  createRotationMatrix,
  createNorm,
  createSelectedInvmod,
  createSelectedXgcd,
  createSelectedCorr,
  createSelectedIfft,
  createSelectedFft,
  createBellNumbers,
  createStirlingS2,
  createSelectedLusolve,
  createSelectedFactorial,
  createSelectedGamma,
  createSymbolicEqual,
  createRationalize,
  createRuleEngineRationalize,
  createDerivative,
  createReferenceDerivative,
  createSimplify,
  createRuleListSimplify,
  createSelectedSimplifyConstant,
  createReferenceSimplifyConstant,
  createSimplifyCore,
  createHelpClass,
  createParser,
  createParserClass,
  createComposition,
  createKldivergence,
  createFreqz,
  createTyped,
  createCompatLgamma,
  createCompatErf,
  createCompatSqrt,
  createConcatForCompat,
  createDiagForCompat,
  createSelectedHypot,
  createLsolveForCompat,
  createInvForCompat,
  createCompatToBest,
  createRoundedStirlingS2,
  createDivide,
  createMean,
  createSubtract,
  createSum,
  createUnaryMinus,
  createXgcd,
  fractionToNumberConversion,
  createZerosAndOnes,
  unscaledDet,
  rungeKuttaTableau,
  mapPairwiseDistances,
  rankFactorizationPinv,
  createMapWithSparseResult,
  runWithBigNumberConfig,
  roundedIntegerQuotient,
  sumDecimal,
  fractionPart,
  replaceJsonPrimitive,
  randomBigNumber,
  installDecimalConstructorSettings,
  installDecimalClone,
  installDecimalTranscendentals,
  createParse,
  type ConfigOptions,
  csIpvec,
  createCsSqr,
  createCsLu,
  configFactory,
  pointLineDistance2d,
  pointLineCrossNormSquared,
  orderedEuclideanDistance,
  createIntersection3d,
  partitionSelectInPlace,
} from './dependencies.js';
import {
  _AccessorNode,
  _ArrayNode,
  _AssignmentNode,
  _BlockNode,
  _ConditionalNode,
  _ConstantNode,
  _FunctionAssignmentNode,
  _FunctionNode,
  _IndexNode,
  _Node,
  _ObjectNode,
  _OperatorNode,
  _ParenthesisNode,
  _RangeNode,
  _RelationalNode,
  _ResultSet,
  _SymbolNode,
  _parse,
  _parseScope,
} from './tiers/tier-10.js';
import { _FibonacciHeap, _ImmutableDenseMatrix, _Index } from './tiers/tier-12.js';
import { _Spa } from './tiers/tier-13.js';
import { factory_log2, numeric, isPrimeFactory, arg, conj, im, re } from './tiers/tier-01.js';
import {
  createSelectedMean,
  createSelectedNumber,
  createSelectedBignumber,
  createSelectedFraction,
  createSelectedComplex,
  createSelectedParse,
  createSelectedCompile,
  createSelectedEvaluate,
  createSelectedCombinations,
  createSelectedCombinationsWithRep,
  createSelectedString,
  createSelectedBoolean,
  createSelectedBigint,
} from './conversions.js';
import { compareText } from './tiers/tier-05.js';
import { equalText } from './tiers/tier-06.js';

const compatConstructors: {
  AccessorNode: ReturnType<typeof createAccessorNode>;
  ArgumentsError: typeof ArgumentsError;
  ArrayNode: ReturnType<typeof createArrayNode>;
  AssignmentNode: ReturnType<typeof createAssignmentNode>;
  BlockNode: ReturnType<typeof createBlockNode>;
  ConditionalNode: ReturnType<typeof createConditionalNode>;
  ConstantNode: ReturnType<typeof createConstantNode>;
  DenseMatrix: typeof BridgeDenseMatrix;
  FibonacciHeap: ReturnType<typeof createFibonacciHeapClass>;
  FunctionAssignmentNode: ReturnType<typeof createFunctionAssignmentNode>;
  FunctionNode: ReturnType<typeof createFunctionNode>;
  ImmutableDenseMatrix: ReturnType<typeof createImmutableDenseMatrixClass>;
  Index: ReturnType<typeof createIndexClass>;
  IndexNode: ReturnType<typeof createIndexNode>;
  Node: ReturnType<typeof createNode>;
  ObjectNode: ReturnType<typeof createObjectNode>;
  OperatorNode: ReturnType<typeof createOperatorNode>;
  ParenthesisNode: ReturnType<typeof createParenthesisNode>;
  RangeNode: ReturnType<typeof createRangeNode>;
  RelationalNode: ReturnType<typeof createRelationalNode>;
  ResultSet: ReturnType<typeof createResultSet>;
  Spa: ReturnType<typeof createSpaClass>;
  SparseMatrix: typeof BridgeSparseMatrix;
  SymbolNode: ReturnType<typeof createSymbolNode>;
  Unit: ReturnType<typeof createUnitClass>;
} = {
  AccessorNode: _AccessorNode,
  ArgumentsError,
  ArrayNode: _ArrayNode,
  AssignmentNode: _AssignmentNode,
  BlockNode: _BlockNode,
  ConditionalNode: _ConditionalNode,
  ConstantNode: _ConstantNode,
  DenseMatrix: BridgeDenseMatrix,
  FibonacciHeap: _FibonacciHeap,
  FunctionAssignmentNode: _FunctionAssignmentNode,
  FunctionNode: _FunctionNode,
  ImmutableDenseMatrix: _ImmutableDenseMatrix,
  Index: _Index,
  IndexNode: _IndexNode,
  Node: _Node,
  ObjectNode: _ObjectNode,
  OperatorNode: _OperatorNode,
  ParenthesisNode: _ParenthesisNode,
  RangeNode: _RangeNode,
  RelationalNode: _RelationalNode,
  ResultSet: _ResultSet,
  Spa: _Spa,
  SparseMatrix: BridgeSparseMatrix,
  SymbolNode: _SymbolNode,
  Unit: createCompatUnitClass(factoryScope),
};

/** Construct the mathjs RNG functions with instance-local configuration and events. */
function createCompatRandomSources(
  config: Parameters<typeof createRandom>[0]['config'],
  on: Parameters<typeof createRandom>[0]['on'],
  typedForIntegerAndPick?: Parameters<typeof createRandom>[0]['typed']
) {
  const typed = factoryScope.typed as Parameters<typeof createRandom>[0]['typed'];
  const dependencies = { typed, config, on };
  const integerAndPick = { ...dependencies, typed: typedForIntegerAndPick ?? typed };
  return {
    random: () => createRandom(dependencies),
    randomInt: () => createRandomInt({ ...integerAndPick, log2: factory_log2 }),
    pickRandom: () => createPickRandom(integerAndPick),
  };
}

/** Create a typed registry with the factory signatures and conversions used by compat. */
function createCompatTyped(registerParser = true): typeof coreTyped {
  const typed = createMathTSTyped() as typeof coreTyped;
  registerCompatFactoryTypes(typed);
  if (registerParser) {
    typed.addConversion(
      {
        from: 'string',
        to: 'Node',
        convert: (value) => _parse(value as string),
      },
      { override: true }
    );
  }
  typed.addConversion(
    {
      from: 'Object',
      to: 'Map',
      convert: createScopeMap as (value: unknown) => unknown,
    },
    { override: true }
  );
  return typed;
}

function isFactoryBundle(value: unknown, ancestors: Set<object>): boolean {
  if (isFactory(value)) return true;
  if (typeof value !== 'object' || value === null || ancestors.has(value)) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) return false;
  ancestors.add(value);
  const entries = Object.values(value);
  const result = entries.length > 0 && entries.every((entry) => isFactoryBundle(entry, ancestors));
  ancestors.delete(value);
  return result;
}

const createFactoryInstance = /* @__PURE__ */ bindFactoryCreator(attachEmitter, runWithConfig);

/** Load a namespace of dependency factories through the mathjs factory loader. */
function tryCreateFactoryBundle(
  factories: Record<string, unknown> | readonly unknown[],
  config: NonNullable<Parameters<typeof createFactoryInstance>[1]>
): unknown {
  if (!isFactoryBundle(factories, new Set())) return undefined;
  return createFactoryInstance(factories as FactoriesInput, config);
}

function selectedTransform<TResult>(
  transform: (deps: Record<string, unknown>) => TResult,
  base: FactoryFunction,
  extraDependencies: string[] = [],
  // mathjs transform factories declare the full dependency list of the raw function they
  // wrap; the selected transform pins that list so its `.dependencies` matches the oracle.
  transformDependencies?: string[]
): FactoryFunction<TResult> {
  return factory(
    base.fn,
    transformDependencies ?? [...base.dependencies, ...extraDependencies],
    (deps: Record<string, unknown>) => transform({ ...deps, [base.fn]: base(deps) }),
    { ...base.meta, isTransformFunction: true }
  );
}

const createSelectedMapTransform: FactoryFunction<ReturnType<typeof createMapTransform>> =
  /* #__PURE__ */ selectedTransform(createMapTransform, createMap);

const createSelectedFilterTransform: FactoryFunction<ReturnType<typeof createFilterTransform>> =
  /* #__PURE__ */ selectedTransform(createFilterTransform, createFilter);

const createSelectedForEachTransform: FactoryFunction<ReturnType<typeof createForEachTransform>> =
  /* #__PURE__ */ selectedTransform(createForEachTransform, createForEach);

const createSelectedMinTransform: FactoryFunction<ReturnType<typeof createMinTransform>> =
  /* #__PURE__ */ selectedTransform(
    createMinTransform,
    createMin,
    [],
    ['typed', 'config', 'numeric', 'smaller', 'isNaN']
  );

const createSelectedMaxTransform: FactoryFunction<ReturnType<typeof createMaxTransform>> =
  /* #__PURE__ */ selectedTransform(
    createMaxTransform,
    createMax,
    [],
    ['typed', 'config', 'numeric', 'larger', 'isNaN']
  );

const createSelectedSumTransform: FactoryFunction<ReturnType<typeof createSumTransform>> =
  /* #__PURE__ */ selectedTransform(
    createSumTransform,
    createCompatBridgeSum,
    [],
    ['typed', 'config', 'add', 'numeric']
  );

const createSelectedCumSumTransform: FactoryFunction<ReturnType<typeof createCumSumTransform>> =
  /* #__PURE__ */ selectedTransform(
    createCumSumTransform,
    createCumSum,
    [],
    ['typed', 'add', 'unaryPlus']
  );

const createSelectedMapSlicesTransform: FactoryFunction<
  ReturnType<typeof createMapSlicesTransform>
> = /* #__PURE__ */ selectedTransform(
  createMapSlicesTransform,
  createCompatMapSlices,
  [],
  ['typed', 'isInteger']
);

const createSelectedMeanTransform: FactoryFunction<ReturnType<typeof createMeanTransform>> =
  /* #__PURE__ */ selectedTransform(createMeanTransform, createSelectedMean);

const createSelectedOrTransform: FactoryFunction<ReturnType<typeof createOrTransform>> =
  /* #__PURE__ */ selectedTransform(
    createOrTransform,
    createOr,
    [],
    ['typed', 'matrix', 'equalScalar', 'DenseMatrix', 'concat']
  );

const createSelectedBitOrTransform: FactoryFunction<ReturnType<typeof createBitOrTransform>> =
  /* #__PURE__ */ selectedTransform(
    createBitOrTransform,
    createBitOr,
    [],
    ['typed', 'matrix', 'equalScalar', 'DenseMatrix', 'concat']
  );

const createSelectedNullishTransform: FactoryFunction<ReturnType<typeof createNullishTransform>> =
  /* #__PURE__ */ selectedTransform(
    createNullishTransform,
    createNullish,
    [],
    ['typed', 'matrix', 'size', 'flatten', 'deepEqual']
  );

const createSelectedColumnTransform: FactoryFunction<ReturnType<typeof createColumnTransform>> =
  /* #__PURE__ */ selectedTransform(
    createColumnTransform,
    createColumn,
    [],
    ['typed', 'Index', 'matrix', 'range']
  );

const createSelectedRowTransform: FactoryFunction<ReturnType<typeof createRowTransform>> =
  /* #__PURE__ */ selectedTransform(
    createRowTransform,
    createRow,
    [],
    ['typed', 'Index', 'matrix', 'range']
  );

const createSelectedConcatTransform: FactoryFunction<ReturnType<typeof createConcatTransform>> =
  /* #__PURE__ */ selectedTransform(
    createConcatTransform,
    createConcat,
    [],
    ['typed', 'matrix', 'isInteger']
  );

const createSelectedAndTransform: FactoryFunction<ReturnType<typeof createAndTransform>> =
  /* #__PURE__ */ selectedTransform(
    createAndTransform,
    createAnd,
    [],
    ['typed', 'matrix', 'zeros', 'add', 'equalScalar', 'isZero', 'not', 'concat']
  );

const createSelectedBitAndTransform: FactoryFunction<ReturnType<typeof createBitAndTransform>> =
  /* #__PURE__ */ selectedTransform(
    createBitAndTransform,
    createBitAnd,
    [],
    ['typed', 'matrix', 'zeros', 'add', 'equalScalar', 'isZero', 'not', 'concat']
  );

const createSelectedDiffTransform: FactoryFunction<ReturnType<typeof createDiffTransform>> =
  /* #__PURE__ */ selectedTransform(
    createDiffTransform,
    createDiff,
    [],
    ['typed', 'matrix', 'subtract', 'number', 'bignumber']
  );

const createSelectedSubsetTransform: FactoryFunction<ReturnType<typeof createSubsetTransform>> =
  /* #__PURE__ */ selectedTransform(
    createSubsetTransform,
    createSubset,
    [],
    ['typed', 'matrix', 'zeros', 'add']
  );

const createSelectedPrintTransform: FactoryFunction<ReturnType<typeof createPrintTransform>> =
  /* #__PURE__ */ selectedTransform(
    createPrintTransform,
    createPrint,
    [],
    ['typed', 'matrix', 'zeros', 'add']
  );

const createSelectedRangeTransform: FactoryFunction<ReturnType<typeof createRangeTransform>> =
  /* #__PURE__ */ selectedTransform(createRangeTransform, createRange);

const createSelectedSolveODE: typeof createSolveODE = /* #__PURE__ */ factory(
  'solveODE',
  [...createSolveODE.dependencies, 'map'],
  (deps: Record<string, unknown>) => createSolveODE(deps)
);

type CountingOperation = (...values: unknown[]) => unknown;

const createSelectedPermutations = /* #__PURE__ */ factory(
  'permutations',
  ['typed', 'factorial'],
  ({ typed, factorial }: { typed: TypedBuilder; factorial: CountingOperation }) =>
    typed('permutations', {
      'number | BigNumber': factorial,
      'number, number': typedPermutations.signatures['number,number'],
      'BigNumber, BigNumber': typedPermutations.signatures['BigNumber,BigNumber'],
    })
);

const createSelectedCatalan = /* #__PURE__ */ factory(
  'catalan',
  [
    'typed',
    'multiplyScalar',
    'divideScalar',
    'isNegative',
    'isInteger',
    'number',
    'typeOf',
    '?bignumber',
    '?bigint',
  ],
  ({
    typed,
    multiplyScalar,
    divideScalar,
    isNegative,
    isInteger,
    number,
    typeOf,
    bignumber,
    bigint,
  }: {
    typed: TypedBuilder;
    multiplyScalar: CountingOperation;
    divideScalar: CountingOperation;
    isNegative: (value: unknown) => boolean;
    isInteger: (value: unknown) => boolean;
    number: (value: unknown) => number;
    typeOf: (value: unknown) => string;
    bignumber?: (value: unknown) => unknown;
    bigint?: (value: unknown) => bigint;
  }) => {
    // Exact Catalan numbers C(0)..C(30) as strings: C(30) is the largest exactly
    // representable double, so the number path seeds from this table and only iterates
    // approximately beyond it (mathjs 15.3.0, #3781, #1564).
    const exactCatalans = [
      '1',
      '1',
      '2',
      '5',
      '14',
      '42',
      '132',
      '429',
      '1430',
      '4862',
      '16796',
      '58786',
      '208012',
      '742900',
      '2674440',
      '9694845',
      '35357670',
      '129644790',
      '477638700',
      '1767263190',
      '6564120420',
      '24466267020',
      '91482563640',
      '343059613650',
      '1289904147324',
      '4861946401452',
      '18367353072152',
      '69533550916004',
      '263747951750360',
      '1002242216651368',
      '3814986502092304',
    ];
    const caches: Record<string, unknown[]> = { number: [], bignumber: [], bigint: [] };

    return typed('catalan', {
      'number | BigNumber | bigint': function (n: unknown): unknown {
        if (!isInteger(n) || isNegative(n)) {
          throw new TypeError('Non-negative integer value expected in function catalan');
        }
        let cache = caches.number;
        let make = number as (v: unknown) => unknown;
        const inputType = typeOf(n);
        if (inputType === 'bigint') {
          cache = caches.bigint;
          make = bigint as (v: unknown) => unknown;
        } else if (inputType === 'BigNumber') {
          cache = caches.bignumber;
          make = bignumber as (v: unknown) => unknown;
        }
        const index = number(n);
        if (cache.length === 0) {
          for (const value of exactCatalans) cache.push(make(value));
        }
        // C(i+1) = C(i) * 2 * (2i+1) / (i+2): every step divides exactly, so the bigint
        // and BigNumber paths stay exact.
        const two = make(2);
        for (let i = cache.length - 1; i < index; i++) {
          cache.push(
            divideScalar(
              multiplyScalar(multiplyScalar(cache[i], two), make(2 * i + 1)),
              make(i + 2)
            )
          );
        }
        return cache[index];
      },
    });
  }
);

const createSelectedMultinomial = /* #__PURE__ */ factory(
  'multinomial',
  ['typed', 'add', 'multiply', 'combinations', 'isInteger', 'isNegative', 'size'],
  ({
    typed,
    add,
    multiply,
    combinations,
    isInteger,
    isNegative,
    size,
  }: {
    typed: TypedBuilder;
    add: CountingOperation;
    multiply: CountingOperation;
    combinations: CountingOperation;
    isInteger: (value: unknown) => boolean;
    isNegative: (value: unknown) => boolean;
    size: (value: unknown) => number[];
  }) => {
    function nonnegativeInteger(ai: unknown): unknown {
      if (!isInteger(ai) || isNegative(ai)) {
        throw new TypeError(
          'Nonnegative integer value expected in function multinomial, but got ' + String(ai)
        );
      }
      return ai;
    }

    function multinomialOf(a: unknown): unknown {
      const dimensions = size(a);
      if (dimensions.length !== 1) {
        throw new DimensionError(dimensions.length, 1);
      }
      // like combinations(0, 0), the empty product is the number 1
      if (dimensions[0] === 0) {
        return 1;
      }
      const entries = (a as { valueOf(): unknown }).valueOf() as unknown[];
      // (a1 + ... + an)! / (a1! ... an!) is the product of the binomial coefficients
      // combinations(a1 + ... + ai, ai) — every step is an exact integer (mathjs 15.3.0,
      // #3790, #1563). The product starts from combinations(a1, a1), so it keeps the type
      // of the entries.
      let sum = nonnegativeInteger(entries[0]);
      let result = combinations(sum, sum);
      for (let i = 1; i < entries.length; i++) {
        const ai = nonnegativeInteger(entries[i]);
        sum = add(sum, ai);
        result = multiply(result, combinations(sum, ai));
      }
      return result;
    }

    return typed('multinomial', {
      // 'Array | Matrix' first: an array argument is the count list, not the first of
      // several scalar arguments (mathjs 15.3.0 #3790, #1563).
      'Array | Matrix': (a: unknown) => multinomialOf(a),
      '...number | BigNumber | bigint | Fraction': (values: unknown[]) => multinomialOf(values),
    });
  }
);

const createSelectedSqrtm: typeof createSqrtm = /* #__PURE__ */ factory(
  'sqrtm',
  createSqrtm.dependencies.filter((dependency) => dependency !== 'matrix'),
  (deps: Record<string, unknown>) => createSqrtmForCompat({ ...deps, matrix: factoryScope.matrix })
);

function selectedStatisticsDispatcher(
  typed: typeof coreTyped,
  name: string,
  overrides: Record<string, unknown> = {}
): typeof coreTyped {
  return new Proxy(typed, {
    apply(target, receiver, args) {
      if (args[0] !== name) return Reflect.apply(target, receiver, args);
      const signatures = Object.fromEntries(
        Object.entries(args[1] as Record<string, unknown>).filter(
          ([signature]) => !/(?:Float32Array|Float64Array|Object|string)/.test(signature)
        )
      );
      return Reflect.apply(target, receiver, [
        name,
        { ...signatures, ...overrides },
        ...args.slice(2),
      ]);
    },
  });
}

function statisticsMapSlices(deps: Record<string, unknown>) {
  return createCompatMapSlices({
    ...deps,
    isInteger: (value: unknown) => Number.isInteger(Number(value)),
  });
}

function unsupportedMedianDimension(): never {
  throw new Error('median(A, dim) is not yet supported');
}

const createSelectedMedian: typeof createMedian = /* #__PURE__ */ factory(
  'median',
  createMedian.dependencies.filter((dependency) => dependency !== 'mapSlices'),
  (deps: Record<string, unknown>) =>
    createMedian({
      ...deps,
      mapSlices: unsupportedMedianDimension,
      typed: selectedStatisticsDispatcher(deps.typed as typeof coreTyped, 'median', {
        'Array | Matrix, number | BigNumber': unsupportedMedianDimension,
      }),
    })
);

const createSelectedMad: typeof createMad = /* #__PURE__ */ factory(
  'mad',
  createMad.dependencies,
  (deps: Record<string, unknown>) =>
    createMad({
      ...deps,
      typed: selectedStatisticsDispatcher(deps.typed as typeof coreTyped, 'mad'),
    })
);

const createSelectedVariance: typeof createVariance = /* #__PURE__ */ factory(
  'variance',
  createVariance.dependencies.filter(
    (dependency) => !['conj', 're', 'parseNumberWithConfig'].includes(dependency)
  ),
  (deps: Record<string, unknown>) => {
    const identity = (value: unknown) => value;
    return createVariance({
      ...deps,
      conj: identity,
      re: identity,
      parseNumberWithConfig: identity,
    });
  }
);

const createSelectedStd: typeof createStd = /* #__PURE__ */ factory(
  'std',
  createStd.dependencies.filter((dependency) => dependency !== 'mapSlices'),
  (deps: Record<string, unknown>) => createStd({ ...deps, mapSlices: statisticsMapSlices(deps) })
);

const createSelectedQuantileSeq: typeof createQuantileSeq = /* #__PURE__ */ factory(
  'quantileSeq',
  createQuantileSeq.dependencies,
  (deps: Record<string, unknown>) =>
    createQuantileSeq({
      ...deps,
      typed: selectedStatisticsDispatcher(deps.typed as typeof coreTyped, 'quantileSeq'),
    })
);

const createSelectedVarianceTransform: FactoryFunction<ReturnType<typeof createVarianceTransform>> =
  /* #__PURE__ */ selectedTransform(
    createVarianceTransform,
    createSelectedVariance,
    [],
    ['typed', 'add', 'subtract', 'multiply', 'divide', 'mapSlices', 'isNaN']
  );

const createSelectedStdTransform: FactoryFunction<ReturnType<typeof createStdTransform>> =
  /* #__PURE__ */ selectedTransform(
    createStdTransform,
    createSelectedStd,
    [],
    ['typed', 'map', 'sqrt', 'variance']
  );

const createSelectedQuantileSeqTransform: FactoryFunction<
  ReturnType<typeof createQuantileSeqTransform>
> = /* #__PURE__ */ factory(
  'quantileSeq',
  [
    'typed',
    'bignumber',
    'add',
    'subtract',
    'divide',
    'multiply',
    'partitionSelect',
    'compare',
    'isInteger',
    'smaller',
    'smallerEq',
    'larger',
    'mapSlices',
  ],
  (deps: Record<string, unknown>) =>
    createQuantileSeqTransform({
      ...deps,
      quantileSeq: createSelectedQuantileSeq(deps),
    }),
  { isTransformFunction: true }
);

const createSelectedEigs: typeof createEigs = /* #__PURE__ */ factory(
  'eigs',
  createEigs.dependencies,
  (deps: Record<string, unknown>) => createEigs(deps)
);

const createSelectedSchur: typeof createSchurForCompat = /* #__PURE__ */ factory(
  'schur',
  [...createSchurForCompat.dependencies, 'identity', 'norm', 'subtract'],
  (deps: Record<string, unknown>) => createSchurForCompat(deps)
);

const createSelectedZeta: typeof createZeta = /* #__PURE__ */ factory(
  'zeta',
  [
    ...createZeta.dependencies.filter((dependency) => dependency !== 'lgamma'),
    'config',
    'equal',
    'isBounded',
    'isNegative',
  ],
  (deps: Record<string, unknown>) =>
    createZeta({
      ...deps,
      lgamma: createLgamma({ ...deps, Complex: deps.Complex ?? factoryScope.Complex }),
    })
);

type ExpmMatrix = {
  size(): number[];
  get(index: [number, number]): unknown;
  create(data: unknown[][]): unknown;
};

const createSelectedExpm = /* #__PURE__ */ factory(
  'expm',
  ['typed', 'abs', 'add', 'identity', 'inv', 'multiply'],
  ({
    typed,
    abs,
    add,
    identity,
    inv,
    multiply,
  }: {
    typed: TypedBuilder;
    abs: (value: unknown) => unknown;
    add: (a: unknown, b: unknown) => unknown;
    identity: (size: number) => unknown;
    inv: (value: unknown) => unknown;
    multiply: (a: unknown, b: unknown) => unknown;
  }) =>
    typed('expm', {
      Matrix: (input: ExpmMatrix) => {
        const size = input.size();
        const n = size[0];
        if (size.length !== 2 || n !== size[1]) {
          throw notSquareError(`Matrix must be square (size: [${size.join(', ')}])`);
        }
        let norm = 0;
        for (let row = 0; row < n; row += 1) {
          let rowTotal = 0;
          for (let col = 0; col < n; col += 1) {
            rowTotal += Number(abs(input.get([row, col])));
          }
          norm = Math.max(norm, rowTotal);
        }
        if (!Number.isFinite(norm)) throw new RangeError('Expected a finite matrix norm');

        const squarings = norm > 1 ? Math.ceil(Math.log2(norm)) : 0;
        const scaled = multiply(input, 2 ** -squarings);
        const order = 13;
        let numerator = identity(n);
        let denominator = numerator;
        let power = scaled;
        let coefficient = 1;
        for (let degree = 1; degree <= order; degree += 1) {
          if (degree > 1) power = multiply(power, scaled);
          coefficient *= (order - degree + 1) / (degree * (2 * order - degree + 1));
          const term = multiply(coefficient, power);
          numerator = add(numerator, term);
          denominator = add(denominator, degree % 2 === 0 ? term : multiply(-1, term));
        }
        let result = multiply(inv(denominator), numerator);
        for (let step = 0; step < squarings; step += 1) result = multiply(result, result);
        if (checks.isSparseMatrix(input))
          return input.create(Object(result).valueOf() as unknown[][]);
        return result;
      },
    })
);

function selectedMatrixFromVectors(
  base: FactoryFunction<(...vectors: unknown[]) => unknown>
): FactoryFunction<(...vectors: unknown[]) => unknown> {
  return factory(base.fn, base.dependencies, (deps: Record<string, unknown>) => {
    const typed = deps.typed as TypedBuilder;
    const matrix = deps.matrix as (data: unknown) => unknown;
    const construct = base(deps) as ReturnType<typeof base> & {
      signatures: { '...any': (vectors: unknown[]) => unknown };
    };
    const assemble = construct.signatures['...any'];
    return new Proxy(
      typed(base.fn, {
        '...Array': assemble,
        '...Matrix': (vectors: { toArray(): unknown[] }[]) =>
          matrix(assemble(vectors.map((vector) => vector.toArray()))),
      }),
      {
        apply(target, receiver, vectors: unknown[]) {
          // Keep implicit conversions local to this selected factory.
          const mixed = vectors.some(Array.isArray) && vectors.every(checks.isCollection);
          return Reflect.apply(
            target,
            receiver,
            mixed
              ? vectors.map((vector) =>
                  checks.isMatrix(vector)
                    ? (vector as typeof vector & { toArray(): unknown[] }).toArray()
                    : vector
                )
              : vectors
          );
        },
      }
    );
  });
}

const createSelectedMatrixFromRows =
  /* #__PURE__ */ selectedMatrixFromVectors(createMatrixFromRows);
const createSelectedMatrixFromColumns =
  /* #__PURE__ */ selectedMatrixFromVectors(createMatrixFromColumns);

/** Return the dependency factories that have compat named exports. */
function compatFactoryExports(): {
  createAcos: typeof createAcos;
  createAcosh: typeof createAcosh;
  createAcot: typeof createAcot;
  createAcoth: typeof createAcoth;
  createAcsc: typeof createAcsc;
  createAcsch: typeof createAcsch;
  createAsec: typeof createAsec;
  createAsech: typeof createAsech;
  createAsin: typeof createAsin;
  createAsinh: typeof createAsinh;
  createAtan: typeof createAtan;
  createAtanh: typeof createAtanh;
  createCos: typeof createCos;
  createCosh: typeof createCosh;
  createCot: typeof createCot;
  createCoth: typeof createCoth;
  createCsc: typeof createCsc;
  createCsch: typeof createCsch;
  createSec: typeof createSec;
  createSech: typeof createSech;
  createSin: typeof createSin;
  createSinh: typeof createSinh;
  createTan: typeof createTan;
  createTanh: typeof createTanh;
  createAbs: typeof createAbs;
  createAddScalar: typeof createAddScalar;
  createArg: typeof createArg;
  createBitNot: typeof createBitNot;
  createClone: typeof createClone;
  createConj: typeof createConj;
  createCube: typeof createCube;
  createEqualScalar: typeof createEqualScalar;
  createErf: typeof createErf;
  createExp: typeof createExp;
  createExpm1: typeof createExpm1;
  createIm: typeof createIm;
  createIsBounded: typeof createIsBounded;
  createIsNaN: typeof createIsNaN;
  createIsNegative: typeof createIsNegative;
  createIsNumeric: typeof createIsNumeric;
  createIsPositive: typeof createIsPositive;
  createIsPrime: typeof createIsPrime;
  createLgamma: typeof createLgamma;
  createLog10: typeof createLog10;
  createLog2: typeof createLog2;
  createMultiplyScalar: typeof createMultiplyScalar;
  createNot: typeof createNot;
  createRe: typeof createRe;
  createSquare: typeof createSquare;
  createSubtractScalar: typeof createSubtractScalar;
  createSqrt: typeof createSqrt;
  createUnaryMinus: typeof createCompatUnaryMinus;
  createFormat: typeof createFormat;
  createPrint: typeof createPrint;
  createPickRandom: typeof createPickRandom;
  createRandom: typeof createRandom;
  createMap: typeof createMap;
  createMapTransform: typeof createSelectedMapTransform;
  createFilter: typeof createFilter;
  createFilterTransform: typeof createSelectedFilterTransform;
  createForEach: typeof createForEach;
  createForEachTransform: typeof createSelectedForEachTransform;
  createIndexTransform: typeof createIndexTransform;
  createRangeTransform: typeof createSelectedRangeTransform;
  createPrintTransform: typeof createSelectedPrintTransform;
  createSubsetTransform: typeof createSelectedSubsetTransform;
  createDiffTransform: typeof createSelectedDiffTransform;
  createBitAndTransform: typeof createSelectedBitAndTransform;
  createAndTransform: typeof createSelectedAndTransform;
  createConcatTransform: typeof createSelectedConcatTransform;
  createRowTransform: typeof createSelectedRowTransform;
  createColumnTransform: typeof createSelectedColumnTransform;
  createNullishTransform: typeof createSelectedNullishTransform;
  createBitOrTransform: typeof createSelectedBitOrTransform;
  createOrTransform: typeof createSelectedOrTransform;
  createMeanTransform: typeof createSelectedMeanTransform;
  createMapSlicesTransform: typeof createSelectedMapSlicesTransform;
  createCumSumTransform: typeof createSelectedCumSumTransform;
  createSumTransform: typeof createSelectedSumTransform;
  createMaxTransform: typeof createSelectedMaxTransform;
  createMinTransform: typeof createSelectedMinTransform;
  createFlatten: typeof createFlatten;
  createSize: typeof createSize;
  createSqueeze: typeof createSqueeze;
  createGetMatrixDataType: typeof createGetMatrixDataType;
  createTypeOf: typeof createTypeOf;
  createMatrix: typeof createSelectedMatrix;
  createEqual: typeof createEqual;
  createIsInteger: typeof createIsInteger;
  createConcat: typeof createConcat;
  createAtan2: typeof createAtan2;
  createBitAnd: typeof createBitAnd;
  createBitOr: typeof createBitOr;
  createBitXor: typeof createBitXor;
  createCompare: typeof createCompare;
  createCompareText: typeof createCompareText;
  createDeepEqual: typeof createDeepEqual;
  createDot: typeof createDot;
  createDotMultiply: typeof createDotMultiply;
  createHasNumericValue: typeof createHasNumericValue;
  createIsFinite: typeof createIsFinite;
  createIsZero: typeof createIsZero;
  createLcm: typeof createLcm;
  createLargerEq: typeof createLargerEq;
  createSmallerEq: typeof createSmallerEq;
  createUnequal: typeof createUnequal;
  createOr: typeof createOr;
  createXor: typeof createXor;
  createAdd: typeof createSelectedAdd;
  createSubtract: typeof createCompatSubtract;
  createDiag: typeof createDiag;
  createIdentity: typeof createIdentity;
  createMatrixFromColumns: typeof createSelectedMatrixFromColumns;
  createMatrixFromRows: typeof createSelectedMatrixFromRows;
  createOnes: typeof createOnes;
  createReshape: typeof createReshape;
  createResize: typeof createCompatResize;
  createTranspose: typeof createTranspose;
  createZeros: typeof createZeros;
  createBin: typeof createBin;
  createHex: typeof createHex;
  createOct: typeof createOct;
  createCbrt: typeof createCbrt;
  createAnd: typeof createAnd;
  createCompareNatural: typeof createCompareNatural;
  createCtranspose: typeof createCtranspose;
  createEqualText: typeof createEqualText;
  createKron: typeof createKron;
  createLeftShift: typeof createLeftShift;
  createNthRoot: typeof createNthRoot;
  createNullish: typeof createNullish;
  createPartitionSelect: typeof createPartitionSelect;
  createRandomInt: typeof createRandomInt;
  createRightArithShift: typeof createRightArithShift;
  createRightLogShift: typeof createSelectedRightLogShift;
  createRound: typeof createRound;
  createSubset: typeof createSubset;
  createTrace: typeof createTrace;
  createMapSlices: typeof createCompatMapSlices;
  createMode: typeof createCompatMode;
  createNumber: typeof createSelectedNumber;
  createCeil: typeof createCeil;
  createFloor: typeof createFloor;
  createGcd: typeof createGcd;
  createMod: typeof createMod;
  createMatrixFromFunction: typeof createMatrixFromFunction;
  createSetSize: typeof createSetSize;
  createSort: typeof createSort;
  createChain: typeof createChain;
  createChainClass: typeof createChainClass;
  createResultSet: typeof createResultSet;
  createBignumber: typeof createSelectedBignumber;
  createFraction: typeof createSelectedFraction;
  createComplex: typeof createSelectedComplex;
  createNumeric: typeof createNumeric;
  createDiff: typeof createDiff;
  createDivideScalar: typeof createDivideScalar;
  createFix: typeof createFix;
  createLarger: typeof createLarger;
  createSign: typeof createSign;
  createSmaller: typeof createSmaller;
  createUnaryPlus: typeof createUnaryPlus;
  createDotDivide: typeof createDotDivide;
  createHypot: typeof createHypot;
  createLog: typeof createLog;
  createNthRoots: typeof createNthRoots;
  createDistance: typeof createDistance;
  createLsolve: typeof createLsolve;
  createUsolve: typeof createUsolve;
  createLsolveAll: typeof createLsolveAll;
  createUsolveAll: typeof createUsolveAll;
  createLog1p: typeof createLog1p;
  createRange: typeof createRange;
  createBernoulli: typeof createBernoulli;
  createNode: typeof createNode;
  createConstantNode: typeof createConstantNode;
  createParenthesisNode: typeof createParenthesisNode;
  createArrayNode: typeof createArrayNode;
  createBlockNode: typeof createBlockNode;
  createOperatorNode: typeof createOperatorNode;
  createRangeNode: typeof createRangeNode;
  createAccessorNode: typeof createAccessorNode;
  createConditionalNode: typeof createConditionalNode;
  createFunctionAssignmentNode: typeof createFunctionAssignmentNode;
  createObjectNode: typeof createObjectNode;
  createIndexNode: typeof createIndexNode;
  createRelationalNode: typeof createRelationalNode;
  createImmutableDenseMatrixClass: typeof createImmutableDenseMatrixClass;
  createIndexClass: typeof createIndexClass;
  createIndex: typeof createIndexFn;
  createSetDifference: typeof createSetDifference;
  createSetIntersect: typeof createSetIntersect;
  createSetDistinct: typeof createSetDistinct;
  createSetCartesian: typeof createSetCartesian;
  createSetIsSubset: typeof createSetIsSubset;
  createSetMultiplicity: typeof createSetMultiplicity;
  createSetPowerset: typeof createSetPowerset;
  createColumn: typeof createColumn;
  createRow: typeof createRow;
  createFibonacciHeapClass: typeof createFibonacciHeapClass;
  createSpaClass: typeof createSpaClass;
  createQr: typeof createQrForCompat;
  createLup: typeof createLup;
  createMax: typeof createMax;
  createMin: typeof createMin;
  createCumSum: typeof createCumSum;
  createSetSymDifference: typeof createSetSymDifference;
  createSum: typeof createCompatBridgeSum;
  createProd: typeof createCompatProd;
  createCount: typeof createCount;
  createMultiply: typeof createSelectedMultiply;
  createDet: typeof createDet;
  createInv: typeof createInv;
  createPow: typeof createPow;
  createCross: typeof createCross;
  createDotPow: typeof createDotPow;
  createSlu: typeof createSlu;
  createUnitClass: typeof createUnitClass;
  createUnitFunction: typeof createUnitFunction;
  createCreateUnit: typeof createCreateUnit;
  createSymbolNode: typeof createSymbolNode;
  createFunctionNode: typeof createFunctionNode;
  createAssignmentNode: typeof createAssignmentNode;
  createParse: typeof createSelectedParse;
  createCompile: typeof createSelectedCompile;
  createEvaluate: typeof createSelectedEvaluate;
  createAtomicMass: typeof compatCreateAtomicMass;
  createAvogadro: typeof compatCreateAvogadro;
  createBohrMagneton: typeof compatCreateBohrMagneton;
  createBohrRadius: typeof compatCreateBohrRadius;
  createBoltzmann: typeof compatCreateBoltzmann;
  createClassicalElectronRadius: typeof compatCreateClassicalElectronRadius;
  createConductanceQuantum: typeof compatCreateConductanceQuantum;
  createCoulomb: typeof compatCreateCoulomb;
  createCoulombConstant: typeof compatCreateCoulombConstant;
  createDeuteronMass: typeof compatCreateDeuteronMass;
  createEfimovFactor: typeof compatCreateEfimovFactor;
  createElectricConstant: typeof compatCreateElectricConstant;
  createElectronMass: typeof compatCreateElectronMass;
  createElementaryCharge: typeof compatCreateElementaryCharge;
  createFaraday: typeof compatCreateFaraday;
  createFermiCoupling: typeof compatCreateFermiCoupling;
  createFineStructure: typeof compatCreateFineStructure;
  createFirstRadiation: typeof compatCreateFirstRadiation;
  createGasConstant: typeof compatCreateGasConstant;
  createGravitationConstant: typeof compatCreateGravitationConstant;
  createGravity: typeof compatCreateGravity;
  createHartreeEnergy: typeof compatCreateHartreeEnergy;
  createInverseConductanceQuantum: typeof compatCreateInverseConductanceQuantum;
  createKlitzing: typeof compatCreateKlitzing;
  createLoschmidt: typeof compatCreateLoschmidt;
  createMagneticConstant: typeof compatCreateMagneticConstant;
  createMagneticFluxQuantum: typeof compatCreateMagneticFluxQuantum;
  createMolarMass: typeof compatCreateMolarMass;
  createMolarMassC12: typeof compatCreateMolarMassC12;
  createMolarPlanckConstant: typeof compatCreateMolarPlanckConstant;
  createMolarVolume: typeof compatCreateMolarVolume;
  createNeutronMass: typeof compatCreateNeutronMass;
  createNuclearMagneton: typeof compatCreateNuclearMagneton;
  createPlanckCharge: typeof compatCreatePlanckCharge;
  createPlanckConstant: typeof compatCreatePlanckConstant;
  createPlanckLength: typeof compatCreatePlanckLength;
  createPlanckMass: typeof compatCreatePlanckMass;
  createPlanckTemperature: typeof compatCreatePlanckTemperature;
  createPlanckTime: typeof compatCreatePlanckTime;
  createProtonMass: typeof compatCreateProtonMass;
  createQuantumOfCirculation: typeof compatCreateQuantumOfCirculation;
  createReducedPlanckConstant: typeof compatCreateReducedPlanckConstant;
  createRydberg: typeof compatCreateRydberg;
  createSackurTetrode: typeof compatCreateSackurTetrode;
  createSecondRadiation: typeof compatCreateSecondRadiation;
  createSpeedOfLight: typeof compatCreateSpeedOfLight;
  createStefanBoltzmann: typeof compatCreateStefanBoltzmann;
  createThomsonCrossSection: typeof compatCreateThomsonCrossSection;
  createVacuumImpedance: typeof compatCreateVacuumImpedance;
  createWeakMixingAngle: typeof compatCreateWeakMixingAngle;
  createWienDisplacement: typeof compatCreateWienDisplacement;
  createLeafCount: typeof createLeafCount;
  createPinv: typeof createPinv;
  createZpk2tf: typeof createZpk2tf;
  createTo: typeof createTo;
  createToBest: typeof createToBest;
  createSplitUnit: typeof createSplitUnit;
  createSparse: typeof createSelectedSparse;
  createIntersect: typeof createSelectedIntersect;
  createResolve: typeof createResolve;
  createSetUnion: typeof createSetUnion;
  createDivide: typeof createSelectedDivide;
  createMean: typeof createSelectedMean;
  createCombinations: typeof createSelectedCombinations;
  createCombinationsWithRep: typeof createSelectedCombinationsWithRep;
  createPolynomialRoot: typeof createPolynomialRoot;
  createExpm: typeof createSelectedExpm;
  createZeta: typeof createSelectedZeta;
  createLyap: typeof createLyap;
  createSylvester: typeof createSylvester;
  createSchur: typeof createSelectedSchur;
  createRotate: typeof createRotate;
  createRotationMatrix: typeof createRotationMatrix;
  createNorm: typeof createNorm;
  createEigs: typeof createSelectedEigs;
  createInvmod: typeof createSelectedInvmod;
  createXgcd: typeof createSelectedXgcd;
  createCorr: typeof createSelectedCorr;
  createStdTransform: typeof createSelectedStdTransform;
  createVarianceTransform: typeof createSelectedVarianceTransform;
  createQuantileSeqTransform: typeof createSelectedQuantileSeqTransform;
  createQuantileSeq: typeof createSelectedQuantileSeq;
  createStd: typeof createSelectedStd;
  createVariance: typeof createSelectedVariance;
  createMad: typeof createSelectedMad;
  createMedian: typeof createSelectedMedian;
  createSqrtm: typeof createSelectedSqrtm;
  createIfft: typeof createSelectedIfft;
  createFft: typeof createSelectedFft;
  createBellNumbers: typeof createBellNumbers;
  createStirlingS2: typeof createStirlingS2;
  createMultinomial: typeof createSelectedMultinomial;
  createCatalan: typeof createSelectedCatalan;
  createPermutations: typeof createSelectedPermutations;
  createSolveODE: typeof createSelectedSolveODE;
  createLusolve: typeof createSelectedLusolve;
  createFactorial: typeof createSelectedFactorial;
  createGamma: typeof createSelectedGamma;
  createSymbolicEqual: typeof createSymbolicEqual;
  createRationalize: typeof createRationalize;
  createRuleEngineRationalize: typeof createRuleEngineRationalize;
  createDerivative: typeof createDerivative;
  createSimplify: typeof createSimplify;
  createRuleListSimplify: typeof createRuleListSimplify;
  createSimplifyConstant: typeof createSelectedSimplifyConstant;
  createReferenceSimplifyConstant: typeof createReferenceSimplifyConstant;
  createSimplifyCore: typeof createSimplifyCore;
  createString: typeof createSelectedString;
  createBoolean: typeof createSelectedBoolean;
  createBigint: typeof createSelectedBigint;
  createHelpClass: typeof createHelpClass;
  createParser: typeof createParser;
  createParserClass: typeof createParserClass;
  createComposition: typeof createComposition;
  createKldivergence: typeof createKldivergence;
  createFreqz: typeof createFreqz;
  createTyped: typeof createTyped;
} {
  return {
    createAcos,
    createAcosh,
    createAcot,
    createAcoth,
    createAcsc,
    createAcsch,
    createAsec,
    createAsech,
    createAsin,
    createAsinh,
    createAtan,
    createAtanh,
    createCos,
    createCosh,
    createCot,
    createCoth,
    createCsc,
    createCsch,
    createSec,
    createSech,
    createSin,
    createSinh,
    createTan,
    createTanh,
    createAbs,
    createAddScalar,
    createArg,
    createBitNot,
    createClone,
    createConj,
    createCube,
    createEqualScalar,
    createErf: createCompatErf,
    createExp,
    createExpm1,
    createIm,
    createIsBounded,
    createIsNaN,
    createIsNegative,
    createIsNumeric,
    createIsPositive,
    createIsPrime,
    createLgamma: createCompatLgamma,
    createLog10,
    createLog2,
    createMultiplyScalar,
    createNot,
    createRe,
    createSquare,
    createSubtractScalar,
    createSqrt: createCompatSqrt,
    createUnaryMinus: createCompatUnaryMinus,
    createFormat,
    createPrint,
    createPickRandom,
    createRandom,
    createMap,
    createMapTransform: createSelectedMapTransform,
    createFilter,
    createFilterTransform: createSelectedFilterTransform,
    createForEach,
    createForEachTransform: createSelectedForEachTransform,
    createIndexTransform,
    createRangeTransform: createSelectedRangeTransform,
    createPrintTransform: createSelectedPrintTransform,
    createSubsetTransform: createSelectedSubsetTransform,
    createDiffTransform: createSelectedDiffTransform,
    createBitAndTransform: createSelectedBitAndTransform,
    createAndTransform: createSelectedAndTransform,
    createConcatTransform: createSelectedConcatTransform,
    createRowTransform: createSelectedRowTransform,
    createColumnTransform: createSelectedColumnTransform,
    createNullishTransform: createSelectedNullishTransform,
    createBitOrTransform: createSelectedBitOrTransform,
    createOrTransform: createSelectedOrTransform,
    createMeanTransform: createSelectedMeanTransform,
    createMapSlicesTransform: createSelectedMapSlicesTransform,
    createCumSumTransform: createSelectedCumSumTransform,
    createSumTransform: createSelectedSumTransform,
    createMaxTransform: createSelectedMaxTransform,
    createMinTransform: createSelectedMinTransform,
    createFlatten,
    createSize,
    createSqueeze,
    createGetMatrixDataType,
    createTypeOf,
    createMatrix: createSelectedMatrix,
    createEqual,
    createIsInteger,
    createConcat: createConcatForCompat,
    createAtan2,
    createBitAnd,
    createBitOr,
    createBitXor,
    createCompare,
    createCompareText,
    createDeepEqual,
    createDot,
    createDotMultiply,
    createHasNumericValue,
    createIsFinite,
    createIsZero,
    createLcm,
    createLargerEq,
    createSmallerEq,
    createUnequal,
    createOr,
    createXor,
    createAdd: createSelectedAdd,
    createSubtract: createCompatSubtract,
    createDiag: createDiagForCompat,
    createIdentity,
    createMatrixFromColumns: createSelectedMatrixFromColumns,
    createMatrixFromRows: createSelectedMatrixFromRows,
    createOnes,
    createReshape,
    createResize: createCompatResize,
    createTranspose,
    createZeros,
    createBin,
    createHex,
    createOct,
    createCbrt,
    createAnd,
    createCompareNatural,
    createCtranspose,
    createEqualText,
    createKron,
    createLeftShift,
    createNthRoot,
    createNullish,
    createPartitionSelect,
    createRandomInt,
    createRightArithShift,
    createRightLogShift: createSelectedRightLogShift,
    createRound,
    createSubset,
    createTrace,
    createMapSlices: createCompatMapSlices,
    createMode: createCompatMode,
    createNumber: createSelectedNumber,
    createCeil,
    createFloor,
    createGcd,
    createMod,
    createMatrixFromFunction,
    createSetSize,
    createSort,
    createChain,
    createChainClass,
    createResultSet,
    createBignumber: createSelectedBignumber,
    createFraction: createSelectedFraction,
    createComplex: createSelectedComplex,
    createNumeric,
    createDiff,
    createDivideScalar,
    createFix,
    createLarger,
    createSign,
    createSmaller,
    createUnaryPlus,
    createDotDivide,
    createHypot: createSelectedHypot,
    createLog,
    createNthRoots,
    createDistance,
    createLsolve: createLsolveForCompat,
    createUsolve,
    createLsolveAll,
    createUsolveAll,
    createLog1p,
    createRange,
    createBernoulli,
    createNode,
    createConstantNode,
    createParenthesisNode,
    createArrayNode,
    createBlockNode,
    createOperatorNode,
    createRangeNode,
    createAccessorNode,
    createConditionalNode,
    createFunctionAssignmentNode,
    createObjectNode,
    createIndexNode,
    createRelationalNode,
    createImmutableDenseMatrixClass,
    createIndexClass,
    createIndex: createIndexFn,
    createSetDifference,
    createSetIntersect,
    createSetDistinct,
    createSetCartesian,
    createSetIsSubset,
    createSetMultiplicity,
    createSetPowerset,
    createColumn,
    createRow,
    createFibonacciHeapClass,
    createSpaClass,
    createQr: createQrForCompat,
    createLup,
    createMax,
    createMin,
    createCumSum,
    createSetSymDifference,
    createSum: createCompatBridgeSum,
    createProd: createCompatProd,
    createCount,
    createMultiply: createSelectedMultiply,
    createDet,
    createInv: createInvForCompat,
    createPow,
    createCross,
    createDotPow,
    createSlu,
    createUnitClass: createCompatUnitClass,
    createUnitFunction,
    createCreateUnit,
    createSymbolNode,
    createFunctionNode,
    createAssignmentNode,
    createParse: createSelectedParse,
    createCompile: createSelectedCompile,
    createEvaluate: createSelectedEvaluate,
    createAtomicMass: compatCreateAtomicMass,
    createAvogadro: compatCreateAvogadro,
    createBohrMagneton: compatCreateBohrMagneton,
    createBohrRadius: compatCreateBohrRadius,
    createBoltzmann: compatCreateBoltzmann,
    createClassicalElectronRadius: compatCreateClassicalElectronRadius,
    createConductanceQuantum: compatCreateConductanceQuantum,
    createCoulomb: compatCreateCoulomb,
    createCoulombConstant: compatCreateCoulombConstant,
    createDeuteronMass: compatCreateDeuteronMass,
    createEfimovFactor: compatCreateEfimovFactor,
    createElectricConstant: compatCreateElectricConstant,
    createElectronMass: compatCreateElectronMass,
    createElementaryCharge: compatCreateElementaryCharge,
    createFaraday: compatCreateFaraday,
    createFermiCoupling: compatCreateFermiCoupling,
    createFineStructure: compatCreateFineStructure,
    createFirstRadiation: compatCreateFirstRadiation,
    createGasConstant: compatCreateGasConstant,
    createGravitationConstant: compatCreateGravitationConstant,
    createGravity: compatCreateGravity,
    createHartreeEnergy: compatCreateHartreeEnergy,
    createInverseConductanceQuantum: compatCreateInverseConductanceQuantum,
    createKlitzing: compatCreateKlitzing,
    createLoschmidt: compatCreateLoschmidt,
    createMagneticConstant: compatCreateMagneticConstant,
    createMagneticFluxQuantum: compatCreateMagneticFluxQuantum,
    createMolarMass: compatCreateMolarMass,
    createMolarMassC12: compatCreateMolarMassC12,
    createMolarPlanckConstant: compatCreateMolarPlanckConstant,
    createMolarVolume: compatCreateMolarVolume,
    createNeutronMass: compatCreateNeutronMass,
    createNuclearMagneton: compatCreateNuclearMagneton,
    createPlanckCharge: compatCreatePlanckCharge,
    createPlanckConstant: compatCreatePlanckConstant,
    createPlanckLength: compatCreatePlanckLength,
    createPlanckMass: compatCreatePlanckMass,
    createPlanckTemperature: compatCreatePlanckTemperature,
    createPlanckTime: compatCreatePlanckTime,
    createProtonMass: compatCreateProtonMass,
    createQuantumOfCirculation: compatCreateQuantumOfCirculation,
    createReducedPlanckConstant: compatCreateReducedPlanckConstant,
    createRydberg: compatCreateRydberg,
    createSackurTetrode: compatCreateSackurTetrode,
    createSecondRadiation: compatCreateSecondRadiation,
    createSpeedOfLight: compatCreateSpeedOfLight,
    createStefanBoltzmann: compatCreateStefanBoltzmann,
    createThomsonCrossSection: compatCreateThomsonCrossSection,
    createVacuumImpedance: compatCreateVacuumImpedance,
    createWeakMixingAngle: compatCreateWeakMixingAngle,
    createWienDisplacement: compatCreateWienDisplacement,
    createLeafCount,
    createPinv,
    createZpk2tf,
    createTo,
    createToBest: createCompatToBest,
    createSplitUnit,
    createSparse: createSelectedSparse,
    createIntersect: createSelectedIntersect,
    createResolve,
    createSetUnion,
    createDivide: createSelectedDivide,
    createMean: createSelectedMean,
    createCombinations: createSelectedCombinations,
    createCombinationsWithRep: createSelectedCombinationsWithRep,
    createPolynomialRoot,
    createExpm: createSelectedExpm,
    createZeta: createSelectedZeta,
    createLyap,
    createSylvester,
    createSchur: createSelectedSchur,
    createRotate,
    createRotationMatrix,
    createNorm,
    createEigs: createSelectedEigs,
    createInvmod: createSelectedInvmod,
    createXgcd: createSelectedXgcd,
    createCorr: createSelectedCorr,
    createStdTransform: createSelectedStdTransform,
    createVarianceTransform: createSelectedVarianceTransform,
    createQuantileSeqTransform: createSelectedQuantileSeqTransform,
    createQuantileSeq: createSelectedQuantileSeq,
    createStd: createSelectedStd,
    createVariance: createSelectedVariance,
    createMad: createSelectedMad,
    createMedian: createSelectedMedian,
    createSqrtm: createSelectedSqrtm,
    createIfft: createSelectedIfft,
    createFft: createSelectedFft,
    createBellNumbers,
    createStirlingS2: createRoundedStirlingS2,
    createMultinomial: createSelectedMultinomial,
    createCatalan: createSelectedCatalan,
    createPermutations: createSelectedPermutations,
    createSolveODE: createSelectedSolveODE,
    createLusolve: createSelectedLusolve,
    createFactorial: createSelectedFactorial,
    createGamma: createSelectedGamma,
    createSymbolicEqual,
    createRationalize,
    createRuleEngineRationalize,
    createDerivative: createReferenceDerivative,
    createSimplify,
    createRuleListSimplify,
    createSimplifyConstant: createSelectedSimplifyConstant,
    createReferenceSimplifyConstant,
    createSimplifyCore,
    createString: createSelectedString,
    createBoolean: createSelectedBoolean,
    createBigint: createSelectedBigint,
    createHelpClass,
    createParser,
    createParserClass,
    createComposition,
    createKldivergence,
    createFreqz,
    createTyped,
  };
}

/**
 * The 63 mathjs-named lazy factories whose constructed function also exists here as
 * `factory_<name>` (#1570, #1821). As in mathjs, each `create<Name>` is the factory
 * itself, not its result: a function made by `factory(name, dependencies, create)`
 * that carries `fn` and `dependencies` and builds the function from a dependency
 * scope (`createAbs({ typed })`). It is the factory that `factory_<name>` was built
 * from, so `createAbs !== factory_abs`. mathjs-style `create*` / `*Dependencies`
 * building for the factories that do NOT exist here stays a compat feature (see
 * docs/migration-guide.md).
 */
export {
  createAbs,
  createAcos,
  createAcosh,
  createAcot,
  createAcsc,
  createAsec,
  createAsin,
  createAsinh,
  createAtan,
  createAtan2,
  createAtanh,
  createCbrt,
  createCeil,
  createCompare,
  createCos,
  createCosh,
  createCot,
  createCreateUnit,
  createCsc,
  createCtranspose,
  createCube,
  createDivide,
  createDot,
  createEqual,
  createExp,
  createExpm1,
  createFix,
  createFloor,
  createGcd,
  createHypot,
  createLarger,
  createLargerEq,
  createLcm,
  createLog,
  createLog10,
  createLog1p,
  createLog2,
  createMax,
  createMean,
  createMin,
  createMod,
  createNorm,
  createNthRoot,
  createPow,
  createRound,
  createSec,
  createSign,
  createSin,
  createSinh,
  createSmaller,
  createSmallerEq,
  createSqrt,
  createSquare,
  createStd,
  createSubtract,
  createSum,
  createTan,
  createTanh,
  createTranspose,
  createUnaryMinus,
  createUnaryPlus,
  createVariance,
  createXgcd,
};

/**
 * A typed registry with exactly the type order and the conversions of mathjs 15.3.0.
 *
 * The native registry prefers the exact conversion (bigint to Fraction) and converts between
 * Fraction and BigNumber. mathjs converts a bigint to a number first and refuses to mix
 * Fraction with BigNumber. A factory built on this registry dispatches as mathjs does, with
 * the same result types and the same `TypeError` messages (#1785, #1836).
 */
function createCompatDispatchTyped(): ReturnType<typeof createTyped> {
  const typed = createTyped(factoryScope);
  typed.removeConversion(fractionToNumberConversion);
  return typed;
}

const compatDispatchTyped = /* #__PURE__ */ createCompatDispatchTyped();
const compatDispatchXgcd = /* #__PURE__ */ createSelectedXgcd({
  ...factoryScope,
  typed: compatDispatchTyped,
} as Parameters<typeof createSelectedXgcd>[0]);

/** Internal host bindings for the mathjs compatibility package. */
export const factory_compatBridge = {
  filledShape: (
    name: string,
    value: 0 | 1,
    normalize: NonNullable<Parameters<typeof createZerosAndOnes>[3]>,
    scope: Parameters<typeof createZerosAndOnes>[2] = factoryScope as typeof factoryScope &
      Parameters<typeof createZerosAndOnes>[2]
  ) => createZerosAndOnes(name, value, scope, normalize),
  unscaledDet,
  rungeKuttaTableau,
  mapPairwiseDistances,
  rankFactorizationPinv,
  /** Bind an alternate sparse result constructor to the compatibility map. */
  createMapWithSparseResult: (
    createSparseResult: Parameters<typeof createMapWithSparseResult>[1]
  ) =>
    createMapWithSparseResult(
      factoryScope.typed as Parameters<typeof createMapWithSparseResult>[0],
      createSparseResult
    ),
  runWithBigNumberConfig,
  roundedIntegerQuotient,
  sumDecimal,
  fractionPart,
  replaceJsonPrimitive,
  randomBigNumber,
  installDecimalConstructorSettings,
  installDecimalClone,
  installDecimalTranscendentals,
  /** Create a parser whose nodes compile with the expression bindings of one instance. */
  createScopedParse(
    mathWithTransform: Record<string, unknown>,
    compatSyntax: boolean,
    decimalLiteral?: (value: unknown) => unknown
  ): ReturnType<typeof createParse> {
    const parseNumeric = decimalLiteral
      ? (value: string, type: string) => {
          const parsed = numeric(value, type);
          return type === 'BigNumber' ? decimalLiteral(parsed) : parsed;
        }
      : numeric;
    return createParse({ ..._parseScope, numeric: parseNumeric, mathWithTransform, compatSyntax });
  },
  constructors: compatConstructors,
  /**
   * The config object that the factories of this package close over: every read goes to the
   * active `runWithConfig` overlay, or to the process config when none is active. The
   * compatibility package instantiates its own factories against it, so that they follow the
   * config of the instance that calls them.
   */
  liveConfig: factoryScope.config as ConfigOptions,
  /**
   * CSparse analysis, factorization and permutation used by the compatibility solvers.
   */
  sparseFactories: {
    csIpvec,
    createCsSqr: createCsSqr as FactoryFunction<(...args: unknown[]) => unknown>,
    createCsLu: createCsLu as FactoryFunction<(...args: unknown[]) => unknown>,
  },
  checks,
  factory,
  attachEmitter,
  configFactory,
  /** Build the unit constructor and registration functions for one compatibility instance. */
  createCompatUnitSources(config: Parameters<typeof createCompatUnitClass>[0]['config']) {
    const listeners: ((current: typeof config, previous: typeof config) => void)[] = [];
    const Unit = createCompatUnitClass({
      ...factoryScope,
      config,
      on: (_event: string, callback: (current: typeof config, previous: typeof config) => void) =>
        listeners.push(callback),
    });
    const deps = { typed: factoryScope.typed, Unit };
    return {
      Unit,
      unit: createUnitFunction(deps),
      createUnit: createCreateUnit(deps),
      update(current: typeof config, previous: typeof config) {
        for (const listener of listeners) listener(current, previous);
      },
    };
  },
  createCompatRandomSources,
  createCompatTyped,
  tryCreateFactoryBundle,
  /**
   * The mathjs `create` of the factory loader, for any input: compat calls it for the
   * inputs that are not the complete bundle, including the empty ones that build a bare
   * instance (#1853).
   */
  createFactoryInstance: createFactoryInstance as (
    factories: unknown,
    config?: NonNullable<Parameters<typeof createFactoryInstance>[1]>,
    selfScoped?: WeakSet<object>,
    importedFactories?: Record<string, unknown>,
    scopeFactoryOutput?: (factory: unknown) => boolean
  ) => unknown,
  compatFactoryExports,
  pointLineDistance2d,
  pointLineCrossNormSquared,
  orderedEuclideanDistance,
  createIntersection3d,
  partitionSelectInPlace,
  string: createSelectedString({ typed: createTyped(factoryScope) }),
  compareText,
  equalText,
  isPrime: isPrimeFactory,
  arg,
  conj,
  im,
  re,
  combinationsWithRep: createSelectedCombinationsWithRep({ typed: createTyped(factoryScope) }),
  combinations: createSelectedCombinations({ typed: createTyped(factoryScope) }),
  xgcd: compatDispatchXgcd,
  gcd: createGcd({ ...factoryScope, typed: compatDispatchTyped } as Parameters<
    typeof createGcd
  >[0]),
  lcm: createLcm({ ...factoryScope, typed: compatDispatchTyped } as Parameters<
    typeof createLcm
  >[0]),
  invmod: createSelectedInvmod({
    ...factoryScope,
    typed: compatDispatchTyped,
    xgcd: compatDispatchXgcd,
  } as Parameters<typeof createSelectedInvmod>[0]),
  permutations: createSelectedPermutations({
    typed: createTyped(factoryScope),
    factorial: factoryScope.factorial,
  }),
  unit: createUnitFunction({ typed: factoryScope.typed, Unit: compatConstructors.Unit }),
  createUnit: createCreateUnit({ typed: factoryScope.typed, Unit: compatConstructors.Unit }),
  sqrt: createCompatSqrt(factoryScope),
  lgamma: createCompatLgamma(factoryScope as Parameters<typeof createCompatLgamma>[0]),
  erf: createCompatErf(factoryScope),
  fraction: createSelectedFraction(factoryScope as Parameters<typeof createSelectedFraction>[0]),
  toBest: createCompatToBest(factoryScope as Parameters<typeof createCompatToBest>[0]),
};
