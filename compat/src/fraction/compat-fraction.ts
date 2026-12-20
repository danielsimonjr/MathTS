/**
 * mathjs 15.3.0 `fraction()` factory: returns fraction.js instances (#1779).
 */
import type {
  BigNumber,
  Fraction as NativeFraction,
  UnitInstance,
} from '@danielsimonjr/mathts-core';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { isDenseMatrix, isSparseMatrix } from '@danielsimonjr/mathts-matrix';
import { setFunctionMetadata } from '../function-metadata.js';
import { toCompatTypedError } from '../errors/typed-errors.js';
import { isBigNumberLike, isOwnBigNumber } from '../parity/parity-g02.js';
import {
  isCompatFractionValue,
  compatFractionClass,
  type CompatFractionValue,
} from './fraction-class.js';

const Fraction = compatFractionClass;

type UnitLike = { value: unknown; clone(): { value: unknown } };

function convertUnitValue(convert: (value: unknown) => unknown, unit: UnitLike): UnitLike {
  const copy = unit.clone() as UnitLike;
  copy.value = convert(unit.value);
  return copy;
}

function mapCollection(value: unknown, convert: (entry: unknown) => unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => mapCollection(entry, convert));
  }
  if (isDenseMatrix(value) || isSparseMatrix(value)) {
    return (value as { map: (callback: (entry: unknown) => unknown) => unknown }).map((entry) =>
      mapCollection(entry, convert)
    );
  }
  const maybeMatrix = value as { map?: (callback: (entry: unknown) => unknown) => unknown };
  if (typeof maybeMatrix.map === 'function') {
    return maybeMatrix.map((entry) => mapCollection(entry, convert));
  }
  return convert(value);
}

const typed = factory_compatBridge.createCompatTyped();
type FractionConversion = Parameters<typeof typed.removeConversion>[0];
const numericTypes = typed as {
  _findType(name: string): { conversionsTo?: FractionConversion[] };
};
// MathJS has no implicit BigNumber or Fraction conversion into either numeric pair.
for (const to of ['number', 'bigint']) {
  for (const conversion of [...(numericTypes._findType(to).conversionsTo ?? [])]) {
    if (conversion.from === 'BigNumber' || conversion.from === 'Fraction') {
      typed.removeConversion({ ...conversion, to });
    }
  }
}

/**
 * Typed `fraction` matching mathjs 15.3.0: fraction.js in/out, integer two-arg
 * validation, and collection mapping.
 */
export const compatFractionFn = typed('fraction', {
  number: (value: number) => {
    if (!Number.isFinite(value) || Number.isNaN(value)) {
      throw new Error(`${value} cannot be represented as a fraction`);
    }
    return new Fraction(value) as CompatFractionValue;
  },

  string: (value: string) => new Fraction(value) as CompatFractionValue,

  'number, number': (numerator: number, denominator: number) =>
    new Fraction(numerator, denominator) as CompatFractionValue,

  'bigint, bigint': (numerator: bigint, denominator: bigint) =>
    new Fraction(numerator, denominator) as CompatFractionValue,

  null: () => new Fraction(0) as CompatFractionValue,

  BigNumber: (value: BigNumber) => new Fraction(value.toString()) as CompatFractionValue,

  bigint: (value: bigint) => new Fraction(value.toString()) as CompatFractionValue,

  Fraction: (value: CompatFractionValue) => value,

  Unit: typed.referToSelf(
    (self: (x: unknown) => unknown) => (value: UnitLike) => convertUnitValue(self, value)
  ),

  Object: (value: { n?: unknown; d?: unknown; s?: unknown }) =>
    new Fraction(value as ConstructorParameters<typeof Fraction>[0]) as CompatFractionValue,

  'Array | Matrix': typed.referToSelf(
    (self: (x: unknown) => unknown) => (value: unknown) => mapCollection(value, self)
  ),
});

const fractionTyped = compatFractionFn;

/** mathjs `fraction` export with the typed factory signatures. */
type FractionScalar = number | string | bigint | boolean | null | BigNumber;

/** The public Fraction converter, including passthrough for existing fractions and units. */
export type CompatFractionFn = {
  (value: NativeFraction): NativeFraction;
  (value: compatFractionClass): compatFractionClass;
  (value: UnitInstance): UnitInstance;
  (value: FractionScalar | { n: number | bigint; d: number | bigint }): CompatFractionValue;
  (numerator: number | string, denominator: number): CompatFractionValue;
  (numerator: bigint, denominator: bigint): CompatFractionValue;
  (values: FractionScalar[]): CompatFractionValue[];
} & typeof fractionTyped;

function fraction(value: NativeFraction): NativeFraction;
function fraction(value: compatFractionClass): compatFractionClass;
function fraction(value: UnitInstance): UnitInstance;
function fraction(
  value: FractionScalar | { n: number | bigint; d: number | bigint }
): CompatFractionValue;
function fraction(numerator: number | string, denominator: number): CompatFractionValue;
function fraction(numerator: bigint, denominator: bigint): CompatFractionValue;
function fraction(values: FractionScalar[]): CompatFractionValue[];
function fraction(this: unknown, value: unknown, _denominator?: unknown): unknown {
  if (arguments.length === 1 && isCompatFractionValue(value)) {
    return value;
  }
  if (arguments.length === 1 && isBigNumberLike(value) && !isOwnBigNumber(value)) {
    return new Fraction(String(value));
  }
  try {
    return Reflect.apply(fractionTyped, this, arguments);
  } catch (error) {
    throw toCompatTypedError(error, fractionTyped, arguments, () => undefined);
  }
}

/** mathjs `fraction` export with immutability passthrough. */
export const compatFractionFnExport: CompatFractionFn = setFunctionMetadata(
  Object.assign(fraction, fractionTyped),
  'name',
  'fraction'
);
