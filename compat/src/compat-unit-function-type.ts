import type { BigNumber, Complex, UnitInstance } from '@danielsimonjr/mathts-core';
import type { unit } from '@danielsimonjr/mathts-functions';
import type { MathjsFraction } from './mathjs-fraction-class.js';

type UnitMagnitude = number | BigNumber | MathjsFraction;

/** The compatibility unit builder, including input using an existing Unit. */
export type CompatUnitFunction = {
  (value: string | UnitMagnitude | UnitInstance): UnitInstance;
  (value: UnitMagnitude | Complex, unit: string | UnitInstance): UnitInstance;
} & typeof unit;
