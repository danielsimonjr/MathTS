type MustBeFalse<T extends false> = T;
import {
  all,
  create,
  matrix,
  sparse,
  type MathArray,
  unit,
  Unit,
  type UnitPrefix,
} from '@danielsimonjr/mathts-compat';

const distance: Unit = unit('1 m');
const centimeters: Unit = distance.to('cm');
const constructed: Unit = new Unit(15, 'cm');
const configured: Unit = create(all).unit('2 km');
export const readings: number[] = [centimeters, constructed, configured].map((x) =>
  x.toNumber('m')
);

const lengthPrefix: UnitPrefix = Unit.UNIT_SYSTEMS.si.LENGTH.prefix;
export const scale: number = lengthPrefix.value;

export const namedRevived: Unit = Unit.fromJSON({ value: 5.2, unit: 'inch' });
export const configuredRevived: Unit = create(all).Unit.fromJSON({ value: null, unit: 'cm' });

export const numericUnits: Unit[] = unit([1, 2]);
export const parsedUnits: Unit[][] = create(all).unit([['2 cm', '3 cm']]);
export const boxedUnits: MathArray<Unit | 0> = unit(matrix([1, 2])).toArray();
export const sparseUnits: MathArray<Unit | 0> = unit(sparse([[0, 1]])).toArray();
export const unboxedUnits = unit(matrix([1, 2]));
export type UnboxedUnitsRejected = MustBeFalse<[typeof unboxedUnits] extends [Unit[]] ? true : false>;
