import type { UnitInstance } from '@danielsimonjr/mathts-core';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import {
  extractHeterogeneousUnitVector,
  numberVector,
  type NumericOrUnit,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';

/** One lower and upper bound for each coordinate, in row order. */
export type OptimizerBounds = NativeMatrixInput<ReadonlyArray<readonly [number, number]>>;

/** Box bounds allowing plain numbers or physical Units per coordinate. */
export type UnitOptimizerBounds =
  OptimizerBounds | ReadonlyArray<readonly [NumericOrUnit, NumericOrUnit]>;

/** A starting point, in flat, row or column form. */
export type OptimizerPoint = readonly number[] | ReadonlyArray<readonly number[]> | VectorMatrix;

/** A starting point allowing plain numbers or physical Units in flat, row, column, or matrix form. */
export type UnitOptimizerPoint =
  | OptimizerPoint
  | readonly UnitInstance[]
  | readonly NumericOrUnit[]
  | ReadonlyArray<readonly NumericOrUnit[]>;

/** Return coordinates in callback order, including a row or column supplied by an expression. */
export function optimizerPoint(name: string, input: OptimizerPoint): number[] {
  if (Array.isArray(input) && Array.isArray(input[0])) {
    if (input.length === 1) return numberVector(name, input[0]);
    if (!input.every((row) => Array.isArray(row) && row.length === 1)) {
      throw new RangeError(`${name}: expected a coordinate vector`);
    }
    return numberVector(
      name,
      input.map((row) => row[0])
    );
  }
  return numberVector(name, input);
}

/**
 * Extract coordinates and per-coordinate Unit templates in callback order from a flat,
 * row, column, or matrix starting point.
 */
export function extractOptimizerPoint(
  name: string,
  input: UnitOptimizerPoint
): { values: number[]; units: (UnitInstance | null)[]; hasUnits: boolean } {
  if (Array.isArray(input) && Array.isArray(input[0])) {
    if (input.length === 1) {
      return extractHeterogeneousUnitVector(name, input[0], 'x0');
    }
    if (!input.every((row) => Array.isArray(row) && row.length === 1)) {
      throw new RangeError(`${name}: expected a coordinate vector`);
    }
    return extractHeterogeneousUnitVector(
      name,
      input.map((row) => row[0]),
      'x0'
    );
  }
  return extractHeterogeneousUnitVector(name, input, 'x0');
}

/** Read coordinate pairs without changing the caller's bounds. */
export function optimizerBounds(input: OptimizerBounds): [number, number][] {
  return nativeMatrixRows(input).map((row) => {
    if (row.length !== 2) throw new RangeError('bounds must contain two endpoints per coordinate');
    return [row[0], row[1]];
  });
}
