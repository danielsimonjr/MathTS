// Factory substrate shared by the domain packages and the functions host.
export {
  configView,
  pushConfigOverlay,
  popConfigOverlay,
  liveAbsTol,
  liveRelTol,
} from './scope.js';
export { getSafeProperty, setSafeProperty, isSafeProperty } from '../type-guards/customs.js';
export { runWithBigNumberConfig } from './bignumber/config.js';
export * as factoryChecks from './factory-guards.js';
export { promoteLogarithm } from './bigint.js';
export { bigHypot, pNormSumInRange } from './bignumber-hypot.js';
export { type BigNumberInstance } from './bignumber/big-number.js';
export {
  bitAndBigNumber,
  bitNotBigNumber,
  bitOrBigNumber,
  bitXor,
  leftShiftBigNumber,
  rightArithShiftBigNumber,
} from './bignumber/bitwise.js';
export {
  installDecimalClone,
  installDecimalConstructorSettings,
} from './bignumber/constructor-settings.js';
export { sumDecimal } from './bignumber/decimal-sum.js';
export { installDecimalTranscendentals } from './bignumber/decimal-transcendentals.js';
export { Decimal } from './bignumber/decimal.js';
export { flooredModSnappedBigNumber } from './bignumber/floored-mod.js';
export { roundedIntegerQuotient } from './bignumber/integer-quotient.js';
export { randomBigNumber } from './bignumber/secure-random.js';
export {
  withWorkPrecision,
  atWorkPrecision,
  type PrecisionClass,
} from './bignumber/work-precision.js';
export { createChainClass, type ChainInstance, type ChainConstructor } from './chain-class.js';
export { createChain } from './chain.js';
export { createClone } from './clone.js';
export { type Complex as FactoryComplex } from './complex-types.js';
export { complexEquals } from './complex.js';
export { translateDeprecatedEpsilon, configFactory } from './config-function.js';
export { createCreateUnit } from './create-unit.js';
export { bindFactoryCreator, type FactoriesInput, type MathTSInstance } from './create.js';
export { deviationSums, scaledDeviationSums } from './deviation-sums.js';
export { prefixedDomainError } from './domain-error.js';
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
} from './factory-guards.js';
export { createFibonacciHeapClass } from './fibonacci-heap.js';
export { callbackArity, parameterName, readParameterList } from './function-source.js';
export { createHasNumericValue } from './has-numeric-value.js';
export { hypotList } from './hypot-list.js';
export { createImmutableDenseMatrixClass } from './immutable-dense-matrix.js';
export { importFactory, type ImportObject, type ImportOptions } from './import.js';
export { createIndex } from './index-function.js';
export { createIsBounded } from './is-bounded.js';
export { isZeroEntry, isExactZero } from './is-exact-zero.js';
export { createIsFinite } from './is-finite.js';
export { createIsInteger } from './is-integer.js';
export { createIsNaN } from './is-nan.js';
export { createIsNegative } from './is-negative.js';
export { createIsNumeric } from './is-numeric.js';
export { createIsPositive } from './is-positive.js';
export { createIsZero } from './is-zero.js';
export { replacer, replaceJsonPrimitive } from './json-replacer.js';
export { createMatAlgo01xDSid } from './mat-algo01x-dsid.js';
export { createMatAlgo02xDS0 } from './mat-algo02x-ds0.js';
export { createMatAlgo03xDSf } from './mat-algo03x-dsf.js';
export { createMatAlgo04xSidSid } from './mat-algo04x-sid-sid.js';
export { createMatAlgo05xSfSf } from './mat-algo05x-sf-sf.js';
export { createMatAlgo06xS0S0 } from './mat-algo06x-s0s0.js';
export { createMatAlgo07xSSf } from './mat-algo07x-ssf.js';
export { createMatAlgo08xS0Sid } from './mat-algo08x-s0sid.js';
export { createMatAlgo09xS0Sf } from './mat-algo09x-s0sf.js';
export { createMatAlgo10xSids } from './mat-algo10x-sids.js';
export { createMatAlgo11xS0s } from './mat-algo11x-s0s.js';
export { createMatAlgo12xSfs } from './mat-algo12x-sfs.js';
export { createMatAlgo13xDD } from './mat-algo13x-dd.js';
export { createMatAlgo14xDs } from './mat-algo14x-ds.js';
export { createMatAlgo15xAs } from './mat-algo15x-as.js';
export { createMatrixAlgorithmSuite } from './matrix-algorithm-suite.js';
export { createIndexClass } from './matrix-index.js';
export {
  type AlgorithmFunction,
  type ElementwiseOperation,
  type IndexInterface,
} from './matrix-types.js';
export { medianInPlace, medianNumbers, minFrom, quickSelectInPlace } from './median-numbers.js';
export { noBignumber, noFraction, noMatrix } from './noop.js';
export { createNumeric } from './numeric.js';
export { optimizeCallback } from './optimize-callback.js';
export { createParseNumberWithConfig, selectedReductionNumberParser } from './parse-number.js';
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
} from './physical-constants.js';
export { realScale, squaresLeaveRange, rootOfSquaresLostDigits, rescaled } from './real-scale.js';
export { createResultSet } from './result-set.js';
export { toSamples } from './samples.js';
export { createSpaClass } from './spa.js';
export { createSplitUnit } from './split-unit.js';
export { createTypeOf } from './type-of.js';
export { createNumberFieldOps, type NumberFieldOps, findTypedImpl } from './typed-impl.js';
export { type TypedFunction, createTyped, fractionToNumberConversion } from './typed.js';
export { createUnitFunction } from './unit-function.js';
