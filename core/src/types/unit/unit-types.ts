/**
 * Shared TypeScript interfaces for the Unit factory (`Unit.ts`).
 *
 * The Unit type is a "function-as-class" (a constructor function whose
 * prototype is built up imperatively) ported from mathjs. These interfaces
 * describe the runtime shapes precisely so `Unit.ts` can be fully type-checked
 * under strict mode without suppression directives or escape-hatch typing.
 *
 * @module @danielsimonjr/mathts-core/types/unit/unit-types
 */
import type { ExactScale } from './exact-scale.js';
import type { JsonTagged } from '../json-tag.js';
import type { Complex as ComplexShape } from '../../type-guards/is.js';
import type { BigNumber } from '../bignumber/bignumber.js';
import type { Complex } from '../complex/complex.js';
import type { Fraction } from '../fraction/fraction.js';

/** A complex number value (re/im pair), as produced by the `Complex` type. */
export type ComplexValue = ComplexShape;

/**
 * Minimal structural view of a BigNumber value: only the instance methods that
 * the Unit factory actually calls when computing angle constants. Not the
 * constructor argument type — live `BigNumber` is not assignable here because
 * `div`/`times` take a narrower operand than this duck type.
 */
export interface BigNumberValue {
  div(other: BigNumberValue | number | string): BigNumberValue;
  times(other: BigNumberValue | number | string): BigNumberValue;
}

/** Structural view of a MathTS Fraction (`numerator` / `denominator`; sign lives in the numerator). */
export interface FractionValue {
  numerator: bigint;
  denominator: bigint;
  isFraction?: boolean;
}

/**
 * Any numeric value a Unit can carry. This is the live runtime types
 * (`NumericScalar` plus boolean), not the duck types `BigNumberValue` /
 * `FractionValue`. Those duck types reject the classes: `BigNumber.div` is
 * contravariant in its operand, and `Fraction` has no `n`/`d`/`s` numbers.
 */
export type Numeric = number | bigint | boolean | BigNumber | Fraction | Complex;

/** A prefix definition such as `{ name: 'k', value: 1e3, scientific: true }`. */
export interface PrefixDef {
  name: string;
  value: number;
  scientific: boolean;
}

/** A named table of prefixes (e.g. PREFIXES.SHORT), keyed by prefix name. */
export type PrefixTable = Record<string, PrefixDef>;

/** A base dimension definition (the 9-element exponent vector + its key). */
export interface BaseUnitDef {
  dimensions: number[];
  key?: string;
}

/** Logarithmic unit kinds (decibel / neper families). */
export type LogarithmicUnitKind =
  'decibel-power' | 'decibel-amplitude' | 'neper' | 'decibel-re-1mw' | 'decibel-re-1w';

/**
 * A unit definition entry in the UNITS table. `dimensions` and `base.key` are
 * populated after the literal is created (see the module-init loops), hence
 * optional. A built-in unit's `value` is its exact scale (`exact`) rounded
 * once; a unit made with `createUnit` has no `exact` and converts by floats.
 */
export interface UnitDef {
  name: string;
  base?: BaseUnitDef;
  prefixes?: PrefixTable;
  value: Numeric | null;
  offset: number;
  dimensions?: number[];
  reciprocal?: boolean;
  /** Turns counted by one of this unit. A cycle-counting unit (Hz, rpm) has 1; absent means 0. */
  cycles?: number;
  /** Converts log-domain readings (dB, Np, …) to a linear SI magnitude. */
  logarithmic?: LogarithmicUnitKind;
  /** The exact scale to SI, from the unit table. Absent for a `createUnit` unit and for VAR. */
  exact?: ExactScale;
  /** The exact `offset`, present whenever `exact` is. */
  exactOffset?: ExactScale;
}

/** A single component of a Unit's unit list (e.g. the `m` in `m/s^2`). */
export interface UnitComponent {
  unit: UnitDef;
  prefix: PrefixDef;
  power: number;
}

/** An entry in a unit system, pairing a unit with a default prefix. */
export interface UnitSystemEntry {
  unit: UnitDef;
  prefix: PrefixDef;
}

/** A unit system (e.g. `si`, `cgs`, `us`, `auto`), keyed by base-dimension. */
export type UnitSystem = Record<string, UnitSystemEntry>;

/** Names `Unit.setUnitSystem` accepts. These are the keys of the built-in system table. */
export type UnitSystemName = 'si' | 'cgs' | 'us' | 'auto';

/** JSON serialization shape produced by `Unit#toJSON`. */
export type UnitJSON = JsonTagged<
  'Unit',
  { value: Numeric | null; unit: string | null; fixPrefix: boolean; skipSimp: boolean }
>;

/** A numeric-type converter (number → BigNumber/Fraction/Complex/number). */
export type ConverterFn = (x: Numeric) => Numeric;

/** The table of numeric-type converters exposed on `Unit.typeConverters`. */
export interface TypeConverters {
  BigNumber: ConverterFn;
  Fraction: ConverterFn;
  Complex: ConverterFn;
  number: ConverterFn;
  [key: string]: ConverterFn;
}

/** Options accepted by `Unit.parse`. */
export interface ParseOptions {
  allowNoUnits?: boolean;
  /** Read a compound with an affine unit (degC, degF) as a temperature interval. */
  affine?: 'difference';
}

/** Options accepted by `Unit#to`. */
export interface ConvertOptions {
  /** `'difference'` converts an interval: no offset is added. Default `'absolute'`. */
  reading?: 'absolute' | 'difference';
}

/** Formatting options accepted by `Unit#format` / `Unit#toBest`. */
export interface UnitFormatOptions {
  offset?: number;
  [key: string]: unknown;
}

/** Options accepted by `Unit.createUnit`. */
export interface CreateUnitOptions {
  override?: boolean;
}

/** Object form of a `createUnit` / `createUnitSingle` definition. */
export interface CreateUnitDefObject {
  definition?: string | UnitInstance;
  prefixes?: string;
  offset?: number;
  baseName?: string;
  aliases?: string[];
  /**
   * Exact scale of one of this unit, to SI, as a scale expression (`'0.1'`,
   * `'ln2'`, `'lbf/inch^2'`, `'1852/3600'`). Same grammar as the built-in unit
   * table: decimals, `pi`, `ln2`, named scales, and built-in unit names. When
   * set, this is the unit's exact scale and the double it rounds to; `definition`
   * still supplies the dimension. Without it a `createUnit` unit has no exact scale.
   */
  exact?: string;
}

/** Config object the Unit factory reads (`config` dep + `on('config')`). */
export interface UnitConfig {
  number: string;
  precision?: number;
  predictable?: boolean;
}

/** Constructor (with static `.I`) for Complex values. */
export interface ComplexConstructor {
  new (re: number, im: number): Complex;
  readonly I: Complex;
}

/** Constructor for BigNumber values. */
export interface BigNumberConstructor {
  new (value: number | string): BigNumber;
  parse?(text: string): BigNumber;
}

/** Constructor for Fraction values. */
export interface FractionConstructor {
  new (
    value: number | bigint | string | Fraction | BigNumber,
    denominator?: number | bigint
  ): Fraction;
}

/** `subtractScalar` is polymorphic: it also subtracts two Units (in splitUnit). */
export interface SubtractScalar {
  (a: UnitInstance, b: UnitInstance): UnitInstance;
  (a: Numeric, b: Numeric): Numeric;
}

/** A binary scalar operation (add/multiply/divide/pow). */
export type ScalarBinaryOp = (a: Numeric, b: Numeric) => Numeric;

/** A unary scalar operation (abs/fix/round). */
export type ScalarUnaryOp = (x: Numeric) => Numeric;

/**
 * The dependency object injected into the Unit factory by the factory system.
 * `on` is optional (`?on` in the dependency list). The index signature reflects that
 * this is a factory *scope* (a string-keyed dependency record that may also carry
 * deps beyond the ones the Unit itself reads), and lets it satisfy the `factory`
 * helper's `Record<string, unknown>` constraint.
 */
export interface UnitDependencies {
  [key: string]: unknown;
  on?: (event: string, callback: (curr: UnitConfig, prev: UnitConfig) => void) => void;
  config: UnitConfig;
  addScalar: ScalarBinaryOp;
  subtractScalar: SubtractScalar;
  multiplyScalar: ScalarBinaryOp;
  divideScalar: ScalarBinaryOp;
  pow: ScalarBinaryOp;
  abs: ScalarUnaryOp;
  fix: ScalarUnaryOp;
  round: ScalarUnaryOp;
  equal: (a: unknown, b: unknown) => boolean;
  isNumeric: (x: unknown) => boolean;
  format: (value: unknown, options?: unknown) => string;
  number: (x: unknown) => number;
  Complex: ComplexConstructor;
  BigNumber: BigNumberConstructor;
  Fraction: FractionConstructor;
}

/** An instance of Unit (the prototype methods + per-instance fields). */
export interface UnitInstance {
  /**
   * The magnitude in SI base units, not the number in the unit that the quantity shows:
   * `new Unit(180, 'deg').value` is `Math.PI` and `new Unit(5, 'km').value` is `5000`.
   * An offset temperature unit keeps its zero point (`new Unit(0, 'degC').value` is `0`),
   * so read kelvin with `toNumeric('K')`. `null` for a unit with no value.
   *
   * To read the number in the shown unit, call `toNumeric()`. To read the number in a
   * named unit, call `toNumeric('deg')`. `toNumber` does the same but is deprecated.
   * mathjs `Unit.value` follows the same rule.
   */
  value: Numeric | null;
  /**
   * Exact SI quantity for a number reading that was normalized through exact
   * scales. Present so A→B conversions can round once. A reader uses it only
   * while `value` is still the double this quantity rounds to.
   */
  _exactSI?: ExactScale;
  /**
   * Clear the exact SI quantity. A compatibility unit (`useExactScales === false`)
   * has no own `_exactSI` name; this does not create one.
   */
  clearExactSI(): void;
  /** Cycle bridge k used by the last `to()` (1 for Hz->rad/s, -1 for rad/s->Hz); 0 otherwise. */
  cycles: number;
  units: UnitComponent[];
  dimensions: number[];
  fixPrefix: boolean;
  skipAutomaticSimplification: boolean;
  type: 'Unit';
  isUnit: boolean;
  /** CODATA absolute uncertainty, when present on a physical constant. */
  uncertainty?: number;
  /** Alias for {@link uncertainty} on physical constants. */
  unc?: number;
  constructor: UnitConstructor;

  clone(): UnitInstance;
  valueType(): string;
  _isDerived(): boolean;
  /** The exact SI scale of the unit list, or null when a component has none. */
  exactScale(): ExactScale | null;
  _normalize(value: Numeric | null | undefined): Numeric | null;
  _denormalize(value: Numeric | null, prefixValue?: Numeric): Numeric | null;
  hasBase(base: BaseUnitDef | string | undefined): boolean;
  equalBase(other: { dimensions: number[] }): boolean;
  equals(other: UnitInstance): boolean;
  add(other: UnitInstance): UnitInstance;
  multiply(other: UnitInstance | Numeric): UnitInstance | Numeric;
  divideInto(numerator: Numeric): UnitInstance | Numeric;
  divide(other: UnitInstance | Numeric): UnitInstance | Numeric;
  pow(p: number): UnitInstance | Numeric;
  abs(): UnitInstance;
  to(valuelessUnit: string | UnitInstance, options?: ConvertOptions): UnitInstance;
  /** @deprecated Use {@link UnitInstance.toNumeric}. It warns once on use. */
  toNumber(valuelessUnit?: string | UnitInstance): number;
  /**
   * The number in the unit the quantity shows, or in `valuelessUnit` when you pass one
   * (`toNumeric('deg')`). `value` is the SI magnitude instead.
   */
  toNumeric(valuelessUnit?: string | UnitInstance): Numeric | null;
  toString(): string;
  toJSON(): UnitJSON;
  valueOf(): string;
  simplify(): UnitInstance;
  toSI(): UnitInstance;
  formatUnits(): string;
  toBest(unitList?: Array<string | UnitInstance>, options?: UnitFormatOptions): UnitInstance;
  format(options?: UnitFormatOptions): string;
  _bestPrefix(offset?: number): PrefixDef;
  splitUnit(parts: Array<string | UnitInstance>): UnitInstance[];
  _numberConverter(): ConverterFn;
}

/** The Unit constructor function together with its static members. */
/** One factor of a reading of {@link UnitConstructor.readingsWithSource}. */
export interface UnitReadingFactor {
  /** The canonical spelling of the factor, for example `um` for the token text `µm`. */
  readonly name: string;
  /** The integer power of the factor. */
  readonly power: number;
  /** The part of the token that the factor reads, with its power, for example `µm` or `m⁺²`. */
  readonly source: string;
}

/** The static side of `Unit`: the constructor, the parser and the unit-system controls. */
export interface UnitConstructor {
  new (value?: Numeric | null, valuelessUnit?: string | UnitInstance): UnitInstance;
  prototype: UnitInstance;
  name: string;

  parse(str: string, options?: ParseOptions): UnitInstance;
  isValuelessUnit(name: string): boolean;
  isValidAlpha(c: string): boolean;
  fromJSON(json: UnitJSON): UnitInstance;
  setUnitSystem(name: string): void;
  getUnitSystem(): string | undefined;
  createUnit(obj: Record<string, unknown>, options?: CreateUnitOptions): UnitInstance | undefined;
  /** The exact SI scale of a valueless unit text, or null when it has none. */
  exactScale(valuelessUnit: string): ExactScale | null;
  /**
   * Every product reading of one glued unit token, before any parse policy
   * (see {@link Unit.readings}).
   */
  readings(
    token: string
  ): ReadonlyArray<ReadonlyArray<{ readonly name: string; readonly power: number }>>;
  /**
   * The readings of {@link Unit.readings} with the source text of each factor
   * (see {@link Unit.readingsWithSource}).
   */
  readingsWithSource(token: string): ReadonlyArray<ReadonlyArray<UnitReadingFactor>>;
  createUnitSingle(name: string, obj?: unknown, options?: CreateUnitOptions): UnitInstance;
  deleteUnit(name: string): void;
  _getNumberConverter(type: string): ConverterFn;
  /**
   * Internal. The function finds the unit and the prefix of one unit spelling, or gives null.
   * Set `unrestricted` to use the unrestricted prefix sets of {@link Unit.readings}.
   */
  _findUnit(name: string, unrestricted?: boolean): { unit: UnitDef; prefix: PrefixDef } | null;

  typeConverters: TypeConverters;
  PREFIXES: Record<string, PrefixTable>;
  BASE_DIMENSIONS: string[];
  BASE_UNITS: Record<string, BaseUnitDef>;
  UNIT_SYSTEMS: Record<string, UnitSystem>;
  UNITS: Record<string, UnitDef>;
}
