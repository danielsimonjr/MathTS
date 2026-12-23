/**
 * Units through the nonlinear least-squares fits (`levenbergMarquardt`, `curvefit`): parameters
 * keep their own units, the residuals share one dimension, and the solver works on numbers.
 *
 * @packageDocumentation
 */

import { Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  attachUnitScale,
  combineUnitScales,
  convertToUnitScale,
  derivedUnitScale,
  isUnitValue,
  normalizeUnitBounds,
  offsetFreeUnit,
  unitToNumber,
  valuelessUnit,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';

/** The unit of each parameter, `null` for a plain number. */
export type ParameterUnits = readonly (UnitInstance | null)[];

/** Box bounds whose finite endpoints have the unit of their parameter. */
export type UnitBoxBounds =
  | readonly (readonly [NumericOrUnit | null | undefined, NumericOrUnit | null | undefined])[]
  | {
      readonly lb: readonly (NumericOrUnit | null | undefined)[];
      readonly ub: readonly (NumericOrUnit | null | undefined)[];
    };

/** Attach the parameter units to the numbers of the solver. */
export function withParameterUnits(p: readonly number[], units: ParameterUnits): NumericOrUnit[] {
  return p.map((v, i) => {
    const unit = units[i] ?? null;
    return unit === null || !Number.isFinite(v) ? v : new Unit(v, unit);
  });
}

/** `[lo, hi]` pairs in the parameter units; `null` and `undefined` are open sides. */
export function unitBoxBounds(
  fn: string,
  bounds: UnitBoxBounds,
  units: ParameterUnits
): [number, number][] {
  const pairs = Array.isArray(bounds)
    ? (bounds as readonly (readonly unknown[])[])
    : units.map((_, i) => {
        const { lb, ub } = bounds as { lb: readonly unknown[]; ub: readonly unknown[] };
        if (lb.length !== units.length || ub.length !== units.length) {
          throw new RangeError(`${fn}: lb and ub must have one entry per parameter`);
        }
        return [lb[i], ub[i]];
      });
  if (pairs.length !== units.length) {
    throw new RangeError(`${fn}: bounds length (${pairs.length}) must match ${units.length}`);
  }
  return normalizeUnitBounds(
    fn,
    pairs.map((p) => [p[0] ?? -Infinity, p[1] ?? Infinity]),
    units
  );
}

/** A residual that returns numbers, with the unit that they count once it ran. */
export interface ResidualAdapter {
  readonly call: (p: number[]) => number[];
  /** `null` for plain residuals; `undefined` before the first call. */
  readonly unit: () => UnitInstance | null | undefined;
}

/**
 * Wrap a vector residual. The first call fixes the unit; every later entry must have the same
 * dimension, because a least-squares solver adds the squares.
 */
export function residualAdapter(
  fn: string,
  residual: (x: never) => unknown,
  units: ParameterUnits
): ResidualAdapter {
  let unit: UnitInstance | null | undefined;
  const plain = units.every((u) => u === null);
  return {
    unit: () => unit,
    call: (p) => {
      const raw = residual((plain ? p : withParameterUnits(p, units)) as never);
      if (!Array.isArray(raw) && !(raw instanceof Float64Array)) {
        throw new TypeError(`${fn}: the residual must return a vector`);
      }
      const entries = raw as readonly unknown[];
      if (unit === undefined) {
        const first = entries.find(isUnitValue);
        unit = first === undefined ? null : offsetFreeUnit(first);
      }
      const target = unit;
      if (target === null) {
        for (let i = 0; i < entries.length; i++) {
          if (typeof entries[i] !== 'number') {
            throw new TypeError(`${fn}: residual[${i}] must be a number`);
          }
        }
        return raw as number[];
      }
      return entries.map((e, i) => {
        if (!isUnitValue(e)) {
          throw new TypeError(
            `${fn}: residual[${i}] must be a Unit compatible with ${target.formatUnits()}`
          );
        }
        return unitToNumber(fn, e, target, `residual[${i}]`);
      });
    },
  };
}

/** Wrap an analytic Jacobian: entry `(i, j)` has the residual unit over the unit of parameter `j`. */
export function jacobianAdapter(
  fn: string,
  jacobian: (x: never) => unknown,
  units: ParameterUnits,
  residualUnit: () => UnitInstance | null | undefined
): (p: number[]) => number[][] {
  let scales: NumericOrUnit[] | undefined;
  return (p) => {
    scales ??= units.map((u) =>
      derivedUnitScale(residualUnit() ?? null, u === null ? null : offsetFreeUnit(u))
    );
    const target = scales;
    const rows = jacobian(withParameterUnits(p, units) as never) as readonly unknown[][];
    return rows.map((row, i) =>
      row.map((e, j) => convertToUnitScale(fn, e, target[j], `jacobian[${i}][${j}]`, false))
    );
  };
}

/** The covariance of fitted parameters: entry `(i, j)` has the product of the two units. */
export function covarianceWithUnits(
  cov: readonly (readonly number[])[],
  units: ParameterUnits
): NumericOrUnit[][] {
  const scales = units.map((u) => derivedUnitScale(u === null ? null : offsetFreeUnit(u), null));
  return cov.map((row, i) =>
    row.map((v, j) => attachUnitScale(v, combineUnitScales(scales[i], scales[j], 'multiply')))
  );
}

/** One value in `unit` as a number: `sigma`, `fScale` and other options that have the unit of `y`. */
export function optionInUnit(
  fn: string,
  value: NumericOrUnit,
  unit: UnitInstance | null,
  role: string
): number {
  const target = unit === null ? 1 : valuelessUnit(offsetFreeUnit(unit));
  return convertToUnitScale(fn, value, target, role);
}
