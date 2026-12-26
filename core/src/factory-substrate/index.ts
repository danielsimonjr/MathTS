// Factory substrate shared by the domain packages and the functions host.
export {
  configView,
  pushConfigOverlay,
  popConfigOverlay,
  liveAbsTol,
  liveRelTol,
} from './runtime/scope.js';
export { getSafeProperty, setSafeProperty, isSafeProperty } from '../type-guards/customs.js';
export { runWithBigNumberConfig } from '../decimal/engine/config.js';
export * as factoryChecks from './predicates/factory-guards.js';
export { promoteLogarithm } from './numeric-support/bigint.js';
export { bigHypot, pNormSumInRange } from './numeric-support/bignumber-hypot.js';
export { type BigNumberInstance } from '../decimal/engine/big-number.js';
export {
  bitAndBigNumber,
  bitNotBigNumber,
  bitOrBigNumber,
  bitXor,
  leftShiftBigNumber,
  rightArithShiftBigNumber,
} from '../decimal/engine/bitwise.js';
export {
  installDecimalClone,
  installDecimalConstructorSettings,
} from '../decimal/engine/constructor-settings.js';
export { sumDecimal } from '../decimal/engine/decimal-sum.js';
export { installDecimalTranscendentals } from '../decimal/engine/decimal-transcendentals.js';
export { Decimal } from '../decimal/engine/decimal.js';
export { flooredModSnappedBigNumber } from '../decimal/engine/floored-mod.js';
export { roundedIntegerQuotient } from '../decimal/engine/integer-quotient.js';
export { randomBigNumber } from '../decimal/engine/secure-random.js';
export {
  withWorkPrecision,
  atWorkPrecision,
  type PrecisionClass,
} from '../decimal/engine/work-precision.js';
export {
  createChainClass,
  type ChainInstance,
  type ChainConstructor,
} from './chain/chain-class.js';
export { createChain } from './chain/chain.js';
export { createClone } from './runtime/clone.js';
export { type Complex as FactoryComplex } from '../types/complex/complex-json.js';
export { complexEquals } from '../types/complex/complex-equality.js';
export { translateDeprecatedEpsilon, configFactory } from './runtime/config-function.js';
export { createCreateUnit } from './unit-support/create-unit.js';
export { bindFactoryCreator, type FactoriesInput, type MathTSInstance } from './runtime/create.js';
export { deviationSums, scaledDeviationSums } from './numeric-support/deviation-sums.js';
export { prefixedDomainError } from './runtime/domain-error.js';
export { getOperator } from './expression-operators.js';
export {
  isBigNumber as factoryIsBigNumber,
  isConstantNode,
  typeOf as factoryTypeOf,
  isFunctionNode,
  isNode,
  isOperatorNode,
  isParenthesisNode,
  isSymbolNode,
  isArrayNode,
  isIndexNode,
  isObjectNode,
  isAccessorNode,
  isMatrix as factoryIsMatrix,
  isDenseMatrix as factoryIsDenseMatrix,
  isSparseMatrix as factoryIsSparseMatrix,
  isUnit as factoryIsUnit,
  isIndex as factoryIsIndex,
  isCollection as factoryIsCollection,
  isRange as factoryIsRange,
  isResultSet,
  isHelp,
  isPartitionedMap,
  isAssignmentNode,
  isBlockNode,
  isConditionalNode,
  isFunctionAssignmentNode,
  isRangeNode,
  isRelationalNode,
  isChain,
} from './predicates/factory-guards.js';
export { createFibonacciHeapClass } from './matrix-algorithms/fibonacci-heap.js';
export { callbackArity, parameterName, readParameterList } from './runtime/function-source.js';
export { createHasNumericValue } from './predicates/has-numeric-value.js';
export { hypotList } from './numeric-support/hypot-list.js';
export { createImmutableDenseMatrixClass } from './matrix-model/immutable-dense-matrix.js';
export {
  publicImportFactory as importFactory,
  type ImportObject,
  type ImportOptions,
} from './runtime/import.js';
export { createIndex } from './matrix-model/index-function.js';
export { createIsBounded } from './predicates/is-bounded.js';
export { isZeroEntry, isExactZero } from './predicates/is-exact-zero.js';
export { createIsFinite } from './predicates/is-finite.js';
export { createIsInteger } from './predicates/is-integer.js';
export { createIsNaN } from './predicates/is-nan.js';
export { createIsNegative } from './predicates/is-negative.js';
export { createIsNumeric } from './predicates/is-numeric.js';
export { createIsPositive } from './predicates/is-positive.js';
export { createIsZero } from './predicates/is-zero.js';
export { replacer, replaceJsonPrimitive } from './runtime/json-replacer.js';
export { createMatAlgo01xDSid } from './matrix-algorithms/mat-algo01x-dsid.js';
export { createMatAlgo02xDS0 } from './matrix-algorithms/mat-algo02x-ds0.js';
export { createMatAlgo03xDSf } from './matrix-algorithms/mat-algo03x-dsf.js';
export { createMatAlgo04xSidSid } from './matrix-algorithms/mat-algo04x-sid-sid.js';
export { createMatAlgo05xSfSf } from './matrix-algorithms/mat-algo05x-sf-sf.js';
export { createMatAlgo06xS0S0 } from './matrix-algorithms/mat-algo06x-s0s0.js';
export { createMatAlgo07xSSf } from './matrix-algorithms/mat-algo07x-ssf.js';
export { createMatAlgo08xS0Sid } from './matrix-algorithms/mat-algo08x-s0sid.js';
export { createMatAlgo09xS0Sf } from './matrix-algorithms/mat-algo09x-s0sf.js';
export { createMatAlgo10xSids } from './matrix-algorithms/mat-algo10x-sids.js';
export { createMatAlgo11xS0s } from './matrix-algorithms/mat-algo11x-s0s.js';
export { createMatAlgo12xSfs } from './matrix-algorithms/mat-algo12x-sfs.js';
export { createMatAlgo13xDD } from './matrix-algorithms/mat-algo13x-dd.js';
export { createMatAlgo14xDs } from './matrix-algorithms/mat-algo14x-ds.js';
export { createMatAlgo15xAs } from './matrix-algorithms/mat-algo15x-as.js';
export { createMatrixAlgorithmSuite } from './matrix-algorithms/matrix-algorithm-suite.js';
export { createIndexClass } from './matrix-model/matrix-index.js';
export {
  type AlgorithmFunction,
  type ElementwiseOperation,
  type IndexInterface,
} from './matrix-model/matrix-types.js';
export {
  medianInPlace,
  medianNumbers,
  minFrom,
  quickSelectInPlace,
} from './numeric-support/median-numbers.js';
export { noBignumber, noFraction, noMatrix } from './runtime/noop.js';
export { createNumeric } from './runtime/numeric.js';
export { optimizeCallback } from './runtime/optimize-callback.js';
export {
  createParseNumberWithConfig,
  selectedReductionNumberParser,
} from './runtime/parse-number.js';
export {
  createFineStructure,
  bindLivePhysicalConstants,
  createSpeedOfLight,
  createGravitationConstant,
  createPlanckConstant,
  createReducedPlanckConstant,
  createMagneticConstant,
  createElectricConstant,
  createVacuumImpedance,
  createCoulomb,
  createCoulombConstant,
  createElementaryCharge,
  createBohrMagneton,
  createConductanceQuantum,
  createInverseConductanceQuantum,
  createMagneticFluxQuantum,
  createNuclearMagneton,
  createKlitzing,
  createJosephson,
  createFaraday,
  createBoltzmann,
  createGasConstant,
  createMolarVolume,
  createMolarMass,
  createMolarMassC12,
  createMolarPlanckConstant,
  createAvogadro,
  createLoschmidt,
  createSackurTetrode,
  createStefanBoltzmann,
  createFirstRadiation,
  createSpectralRadiance,
  createSecondRadiation,
  createWienDisplacement,
  createElectronMass,
  createProtonMass,
  createNeutronMass,
  createDeuteronMass,
  createAtomicMass,
  createBohrRadius,
  createClassicalElectronRadius,
  createGravity,
  createPlanckLength,
  createPlanckMass,
  createPlanckTime,
  createPlanckCharge,
  createPlanckTemperature,
  createHartreeEnergy,
  createQuantumOfCirculation,
  createRydberg,
  createThomsonCrossSection,
  createWeakMixingAngle,
  createEfimovFactor,
  createFermiCoupling,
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
  codataUncertainty,
} from './unit-support/physical-constants.js';
export {
  realScale,
  squaresLeaveRange,
  rootOfSquaresLostDigits,
  rescaled,
} from './numeric-support/real-scale.js';
export { createResultSet } from './matrix-model/result-set.js';
export { toSamples } from './numeric-support/samples.js';
export { createSpaClass } from './matrix-algorithms/spa.js';
export { createSplitUnit } from './unit-support/split-unit.js';
export { createTypeOf } from './predicates/type-of.js';
export { createNumberFieldOps, type NumberFieldOps, findTypedImpl } from './runtime/typed-impl.js';
export { type TypedFunction, createTyped, fractionToNumberConversion } from './runtime/typed.js';
export { createUnitFunction } from './unit-support/unit-function.js';
