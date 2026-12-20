import type { BigNumber, Complex, UnitInstance } from '@danielsimonjr/mathts-core';
import type { BridgeMatrix, unit } from '@danielsimonjr/mathts-functions';
import type { CollectionMatrix, MathArray } from './collection-types.js';
import type { CompatFractionValue } from '../fraction/fraction-class.js';

type UnitMagnitude = number | BigNumber | CompatFractionValue;
type UnitEntry = string | UnitMagnitude | bigint | UnitInstance;

/** The compatibility unit builder, including input using an existing Unit. */
export type CompatUnitFunction = {
  (value: UnitEntry[]): UnitInstance[];
  (value: UnitEntry[][]): UnitInstance[][];
  (value: MathArray<UnitEntry>): MathArray<UnitInstance>;
  // Sparse storage supplies numeric zeros for entries absent from the matrix.
  (value: BridgeMatrix): CollectionMatrix<UnitInstance | 0>;
  (value: string | UnitMagnitude | UnitInstance): UnitInstance;
  (value: UnitMagnitude | Complex, unit: string | UnitInstance): UnitInstance;
} & typeof unit;
