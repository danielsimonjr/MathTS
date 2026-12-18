/**
 * The relocated, feature-complete `Unit` — the mathjs-derived unit system now
 * living in core and wired to core's own primitives (Unit-merge Phase 1.2).
 *
 * `createUnitClass` is the raw factory (exported for callers that want to build a
 * Unit against a custom dependency set); `Unit` is that factory already
 * instantiated with core's `unitDependencies`, ready to use.
 */
import { createUnitClass } from './Unit.js';
import { defaultUnitDependencies } from './dependencies.js';
import {
  addScalar,
  subtractScalar,
  multiplyScalar,
  divideScalar,
  pow,
  abs,
  fix,
  round,
  equal,
  isNumeric,
  number,
} from '../../scalar-arithmetic/scalar.js';
import { Complex, I, isComplex } from '../complex/complex.js';
import type { UnitConstructor } from './unit-types.js';

export { createUnitClass, unitReadingSearchSteps, MAX_UNIT_STRING_LENGTH } from './Unit.js';
/** The default scalar operations injected into the Unit factory. */
const unitDependencies = defaultUnitDependencies({
  addScalar,
  subtractScalar,
  multiplyScalar,
  divideScalar,
  pow,
  abs,
  fix,
  round,
  equal,
  isNumeric,
  number,
  Complex,
  I,
  isComplex,
});
export type {
  BigNumberValue,
  ComplexValue,
  ComplexConstructor,
  BigNumberConstructor,
  FractionConstructor,
  FractionValue,
  Numeric,
  PrefixDef,
  PrefixTable,
  BaseUnitDef,
  UnitDef,
  UnitComponent,
  UnitSystemEntry,
  UnitSystem,
  UnitSystemName,
  UnitJSON,
  UnitReadingFactor,
  ConverterFn,
  TypeConverters,
  ParseOptions,
  ConvertOptions,
  UnitFormatOptions,
  CreateUnitOptions,
  CreateUnitDefObject,
  UnitConfig,
  SubtractScalar,
  ScalarBinaryOp,
  ScalarUnaryOp,
  UnitDependencies,
  UnitInstance,
  UnitConstructor,
} from './unit-types.js';
export {
  UNIT_EXACT_SCALE,
  PI_EXACT_SCALE,
  LN2_EXACT_SCALE,
  NAMED_IRRATIONALS,
  namedIrrationalScale,
  irrationalPower,
  isRationalScale,
  decimalExactScale,
  exactScaleOf,
  binaryExactScale,
  ratioExactScale,
  multiplyExactScales,
  divideExactScales,
  powerExactScale,
  addExactScales,
  exactScalesEqual,
  exactScaleToNumber,
  clearExactScaleNumberCache,
  exactScaleNumberCacheSize,
  formatExactScale,
  readScaleExpression,
} from './exact-scale.js';
export type { ExactScale, IrrationalName, IrrationalPowers } from './exact-scale.js';
export {
  NAMED_SCALES,
  UNIT_ROWS,
  UNIT_ROW_ALIASES,
  REFUSED_UNIT_SPELLINGS,
  AMBIGUOUS_UNIT_SPELLINGS,
  namedExactScale,
  readUnitScale,
  getUnitRow,
  unitRowExactScale,
  unitRowValue,
  unitRowExactOffset,
  UNIT_PREFIX_SETS,
  unitPrefixExactScale,
  getUnitPrefix,
} from './unit-table.js';
export type { UnitRow, UnitBaseKey, UnitPrefixSetKey, UnitPrefix } from './unit-table.js';

/** The core `Unit` class, pre-wired to core's numeric primitives. */
export const Unit: UnitConstructor = createUnitClass(
  unitDependencies as unknown as Parameters<typeof createUnitClass>[0]
) as UnitConstructor;
