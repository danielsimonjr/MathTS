/**
 * The unknowns of a solve block: named scalars and vectors of numbers or Units, laid out as the
 * number vector that a solver works on.
 *
 * @packageDocumentation
 */

import type { UnitInstance } from '@danielsimonjr/mathts-core';
import {
  isUnitValue,
  unitToNumber,
  valuelessUnit,
  wrapUnit,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';

/** Values by name: a number or Unit, or a vector of them. */
export type SolveBlockValues = Record<string, NumericOrUnit | NumericOrUnit[]>;

/** Guess values by name. */
export type SolveBlockGuess = Readonly<Record<string, NumericOrUnit | readonly NumericOrUnit[]>>;

/** How the unknowns lie in the vector of the solver. */
export interface UnknownLayout {
  readonly names: readonly string[];
  readonly length: number;
  /** The unit of each component, `null` for a number. */
  readonly units: readonly (UnitInstance | null)[];
  /** The numbers of a guess, in the units of the layout. */
  readonly pack: (guess: SolveBlockGuess) => number[];
  /** The named values of a solver vector. */
  readonly unpack: (x: readonly number[]) => SolveBlockValues;
}

const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Check a list of names of unknowns, functions or parameters. */
export function assertNames(fn: string, what: string, names: readonly string[]): void {
  if (!Array.isArray(names) || names.some((n) => typeof n !== 'string' || !NAME.test(n))) {
    throw new TypeError(`${fn}: ${what} must be an array of identifiers`);
  }
  if (new Set(names).size !== names.length) throw new RangeError(`${fn}: repeated name in ${what}`);
}

/** Lay out `names` with the shapes and units of a first guess. */
export function layoutUnknowns(
  fn: string,
  names: readonly string[],
  first: SolveBlockGuess
): UnknownLayout {
  const shapes = names.map((name) => {
    const guess = Object.hasOwn(first, name) ? first[name] : undefined;
    if (guess === undefined) throw new TypeError(`${fn}: the unknown "${name}" has no guess value`);
    const list = Array.isArray(guess) ? (guess as readonly NumericOrUnit[]) : [guess];
    if (list.length === 0) throw new RangeError(`${fn}: the guess of "${name}" is empty`);
    return { size: list.length, vector: Array.isArray(guess), list: list as NumericOrUnit[] };
  });
  const units = shapes.flatMap(({ list }) =>
    list.map((v) => (isUnitValue(v) ? valuelessUnit(v) : null))
  );

  const pack = (guess: SolveBlockGuess): number[] => {
    let k = 0;
    return names.flatMap((name, i) => {
      const value = Object.hasOwn(guess, name) ? guess[name] : undefined;
      const list = Array.isArray(value) ? (value as readonly unknown[]) : [value];
      if (list.length !== shapes[i].size) {
        throw new RangeError(`${fn}: the guess of "${name}" must have ${shapes[i].size} value(s)`);
      }
      return list.map((v) => {
        const unit = units[k++];
        const role = `the guess of "${name}"`;
        if (unit !== null && isUnitValue(v)) return unitToNumber(fn, v, unit, role);
        if (unit !== null || typeof v !== 'number') {
          throw new TypeError(
            `${fn}: ${role} must be ${unit === null ? 'a number' : `a Unit in ${unit.formatUnits()}`}`
          );
        }
        if (!Number.isFinite(v)) throw new RangeError(`${fn}: ${role} must be finite`);
        return v;
      });
    });
  };

  const unpack = (x: readonly number[]): SolveBlockValues => {
    const out: SolveBlockValues = {};
    let k = 0;
    names.forEach((name, i) => {
      const { size, vector } = shapes[i];
      const values = Array.from({ length: size }, () => {
        const v = wrapUnit(x[k], units[k]);
        k++;
        return v;
      });
      out[name] = vector ? values : values[0];
    });
    return out;
  };
  return { names, length: units.length, units, pack, unpack };
}
