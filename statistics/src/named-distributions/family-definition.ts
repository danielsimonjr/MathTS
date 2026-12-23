import { type Distribution } from '../families/types.js';
import { type Generator } from '../random-generators/generator.js';

/** One parameter of a named family. */
export interface FamilyParameter {
  /** Name, as MATLAB writes it. */
  name: string;
  /** Value when the argument is absent; a parameter without it is required. */
  default?: number;
  /** Whether a value is in the parameter space. */
  valid: (value: number) => boolean;
}

/**
 * A distribution family that has a name. The parameters are those of MATLAB `makedist`/`cdf` for a
 * family that MATLAB has, so `cdf('Gamma', x, a, b)` has the *scale* `b`.
 */
export interface NamedFamily {
  /** Canonical name (MATLAB spelling). */
  name: string;
  /** Other names; the case, spaces, `-` and `_` do not matter. */
  aliases?: readonly string[];
  /** Parameters in the order of the arguments. */
  parameters: readonly FamilyParameter[];
  /** Condition on the parameters together, after each one is valid. */
  jointlyValid?: (...values: number[]) => boolean;
  /** Distribution object for valid parameters. */
  make: (...values: number[]) => Distribution;
  /** Direct sampler, when it is better than `make(...).sampleWith` (it can accept a zero scale). */
  draw?: (generator: Generator, values: readonly number[]) => number;
}

const finite = (v: number): boolean => Number.isFinite(v);
const positive = (v: number): boolean => v > 0 && v < Infinity;

/** A parameter that can be any finite number. */
export const real = (name: string, value?: number): FamilyParameter => ({
  name,
  default: value,
  valid: finite,
});
/** A positive, finite parameter. */
export const above0 = (name: string, value?: number): FamilyParameter => ({
  name,
  default: value,
  valid: positive,
});
/** A probability in `[0, 1]`. */
export const probabilityParameter = (name: string, value?: number): FamilyParameter => ({
  name,
  default: value,
  valid: (v) => v >= 0 && v <= 1,
});
/** A non-negative integer. */
export const countParameter = (name: string, value?: number): FamilyParameter => ({
  name,
  default: value,
  valid: (v) => Number.isInteger(v) && v >= 0,
});

/** Whether every parameter of `family` is in its space. */
export function parametersAreValid(family: NamedFamily, values: readonly number[]): boolean {
  return (
    family.parameters.every((p, i) => p.valid(values[i])) &&
    (family.jointlyValid?.(...values) ?? true)
  );
}
