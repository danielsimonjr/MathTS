import { all, create, unit, Unit, type UnitPrefix } from '@danielsimonjr/mathts-compat';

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
