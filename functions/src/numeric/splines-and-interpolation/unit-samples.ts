/**
 * Units through the interpolation routines: samples and queries become numbers in the units of
 * the first samples, and the interpolated value gets the unit of `y` back.
 *
 * @packageDocumentation
 */

import { type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  convertQueryPoint,
  extractNumericOrUnitVector,
  holdsUnits,
  isUnitValue,
  unitToNumber,
  vectorMatrixEntries,
  wrapUnit,
  type NumericOrUnit,
  type NumericOrUnitVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';

/** Samples in plain numbers, with the units that the numbers count (`null` for a plain vector). */
export interface UnitSamples {
  readonly xs: number[];
  readonly ys: number[];
  readonly xUnit: UnitInstance | null;
  readonly yUnit: UnitInstance | null;
}

/** Read the samples of an interpolation, or `null` when neither vector holds a Unit. */
export function readUnitSamples(fn: string, x: unknown, y: unknown): UnitSamples | null {
  if (!holdsUnits(x) && !holdsUnits(y)) return null;
  const { values: xs, unit: xUnit } = extractNumericOrUnitVector(fn, x, 'x-coordinates');
  const { values: ys, unit: yUnit } = extractNumericOrUnitVector(fn, y, 'y-values');
  return { xs, ys, xUnit, yUnit };
}

/** Turn a numeric interpolant of {@link UnitSamples} into one that takes and returns Units. */
export function unitInterpolant(
  fn: string,
  samples: UnitSamples,
  evaluate: (q: number) => number
): (q: NumericOrUnit) => NumericOrUnit {
  return (q) =>
    wrapUnit(evaluate(convertQueryPoint(fn, q, samples.xUnit, 'query point')), samples.yUnit);
}

/** {@link unitInterpolant} at one query or at a vector of queries. */
export function evaluateUnitQueries(
  fn: string,
  samples: UnitSamples,
  q: unknown,
  evaluate: (q: number) => number
): NumericOrUnit | NumericOrUnit[] {
  const at = unitInterpolant(fn, samples, evaluate);
  if (typeof q === 'number' || isUnitValue(q)) return at(q);
  const entries: readonly unknown[] = Array.isArray(q)
    ? q
    : q instanceof Float64Array
      ? Array.from(q)
      : vectorMatrixEntries(fn, q as VectorMatrix);
  return entries.map((e) => at(e as NumericOrUnit));
}

/**
 * A fill value for out-of-range queries as a number in the unit of `y`. `NaN`, `±Infinity` and
 * `'extrapolate'` pass; another plain number beside Unit samples has no unit and throws.
 */
export function fillValueInYUnit<T extends string>(
  fn: string,
  fill: NumericOrUnit | T,
  yUnit: UnitInstance | null
): number | T {
  if (typeof fill === 'string') return fill;
  if (isUnitValue(fill)) {
    if (yUnit === null) {
      throw new TypeError(`${fn}: the fill value is a Unit but the y-values are plain numbers`);
    }
    return unitToNumber(fn, fill, yUnit, 'fill value');
  }
  if (yUnit !== null && Number.isFinite(fill)) {
    throw new TypeError(
      `${fn}: the fill value must be a Unit compatible with ${yUnit.formatUnits()}`
    );
  }
  return fill;
}

/** The `fill_value` option of `interp1d` for Unit samples, converted by {@link fillValueInYUnit}. */
export function fillOptionInYUnit(
  fn: string,
  fill: NumericOrUnit | readonly [NumericOrUnit, NumericOrUnit] | 'extrapolate' | undefined,
  samples: UnitSamples
): number | [number, number] | 'extrapolate' | undefined {
  if (fill === undefined) return undefined;
  if (!Array.isArray(fill)) {
    return fillValueInYUnit(fn, fill as NumericOrUnit | 'extrapolate', samples.yUnit);
  }
  const [below, above] = fill as readonly [NumericOrUnit, NumericOrUnit];
  return [
    fillValueInYUnit<never>(fn, below, samples.yUnit),
    fillValueInYUnit<never>(fn, above, samples.yUnit),
  ];
}

export type { NumericOrUnit, NumericOrUnitVector };
