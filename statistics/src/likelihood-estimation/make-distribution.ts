import { empiricalDist } from '../families/parametric-families/data-families.js';
import { outcomeProbabilities } from '../families/multivariate-families/multinomial.js';
import { piecewiseLinearDist } from '../families/shape-families/piecewise-linear.js';
import { type Distribution } from '../families/types.js';
import { truncate, type TruncatedDistribution } from '../distribution-functions/truncate-dist.js';
import {
  distributionByName,
  distributionNames,
  findFamily,
  randomFromDist,
} from '../named-distributions/by-name.js';
import { type NumericResult } from '../named-distributions/broadcasting.js';
import { type RandomFunctionArg } from '../named-distributions/family-functions.js';

/** A distribution object that knows its name and parameters. */
export interface NamedDistribution extends Distribution {
  /** Canonical name of the family. */
  readonly distributionName: string;
  /** Names of the parameters. */
  readonly parameterNames: string[];
  /** Values, in the order of `parameterNames`. */
  readonly parameterValues: (number | number[])[];
  /** The distribution restricted to `[lower, upper]`. */
  truncate: (lower: number, upper: number) => TruncatedDistribution;
  /** Interquartile range. */
  iqr: () => number;
  /** Random numbers with the size arguments of `rand`. */
  random: (...args: RandomFunctionArg[]) => NumericResult;
}

/** Parameters by name; the case does not matter. */
export type NamedParameters = Readonly<Record<string, number | ArrayLike<number>>>;

/** Families whose parameters are vectors. */
const VECTOR_FAMILIES: Record<
  string,
  { name: string; parameters: string[]; make: (...v: number[][]) => Distribution }
> = {
  multinomial: {
    name: 'Multinomial',
    parameters: ['probabilities'],
    make: (p) => {
      const weights = outcomeProbabilities('makedist', p);
      return empiricalDist(
        weights.map((_, i) => i + 1),
        { weights }
      );
    },
  },
  piecewiselinear: {
    name: 'PiecewiseLinear',
    parameters: ['x', 'Fx'],
    make: (x, Fx) => piecewiseLinearDist(x, Fx),
  },
};

function named(
  dist: Distribution,
  distributionName: string,
  parameterNames: string[],
  parameterValues: (number | number[])[]
): NamedDistribution {
  return Object.assign({}, dist, {
    distributionName,
    parameterNames,
    parameterValues,
    truncate: (lower: number, upper: number) => truncate(dist, lower, upper),
    iqr: () => dist.quantile(0.75) - dist.quantile(0.25),
    random: (...args: RandomFunctionArg[]) => randomFromDist(dist, ...args),
  });
}

/**
 * Create a distribution object from its name and named parameters (MATLAB `makedist`).
 *
 * `makedist()` lists the names. The parameters and their names are those of MATLAB, and the
 * absent ones have the MATLAB default. `'Multinomial'` (`{ probabilities }`, the outcomes are
 * `1, 2, ...`) and `'PiecewiseLinear'` (`{ x, Fx }`) take vectors. `distributionByName` takes the
 * parameters by position.
 *
 * @param name - Name of the family; the case does not matter
 * @param parameters - Parameters by name, or one number for each parameter in order
 *
 * @example
 * ```ts
 * makedist('Normal', { mu: 75, sigma: 10 }).cdf(75); // 0.5
 * makedist('Weibull', 2, 1.5).parameterNames; // ['A', 'B']
 * ```
 */
export function makedist(): string[];
export function makedist(name: string, parameters?: NamedParameters): NamedDistribution;
export function makedist(name: string, ...parameters: number[]): NamedDistribution;
export function makedist(
  name?: string,
  ...parameters: (number | NamedParameters | undefined)[]
): string[] | NamedDistribution {
  const fn = 'makedist';
  if (name === undefined) {
    return [...distributionNames(), ...Object.values(VECTOR_FAMILIES).map((f) => f.name)].sort();
  }
  if (typeof name !== 'string') throw new TypeError(`${fn}: name must be a string`);
  const vector = VECTOR_FAMILIES[name.toLowerCase().replace(/[\s_-]/g, '')];
  const [first] = parameters;
  if (vector) {
    if (typeof first !== 'object' || first === null) {
      throw new TypeError(`${fn}: ${vector.name} needs { ${vector.parameters.join(', ')} }`);
    }
    const values = readByName(fn, vector.name, vector.parameters, first).map((v, i) => {
      if (v === undefined || typeof v === 'number') {
        throw new TypeError(`${fn}: ${vector.parameters[i]} must be an array of numbers`);
      }
      return Array.from(v);
    });
    return named(vector.make(...values), vector.name, vector.parameters, values);
  }

  const family = findFamily(fn, name);
  const names = family.parameters.map((p) => p.name);
  let given: (number | undefined)[];
  if (typeof first === 'object' && first !== null) {
    if (parameters.length > 1)
      throw new TypeError(`${fn}: give the parameters by name or by position`);
    given = readByName(fn, family.name, names, first).map((v, i) => {
      if (v !== undefined && typeof v !== 'number') {
        throw new TypeError(`${fn}: ${names[i]} must be a number`);
      }
      return v;
    });
  } else {
    given = parameters.map((v) => {
      if (v !== undefined && typeof v !== 'number') {
        throw new TypeError(`${fn}: the parameters must be numbers`);
      }
      return v;
    });
    if (given.length > names.length) {
      throw new TypeError(`${fn}: ${family.name} has ${names.length} parameters`);
    }
  }
  const values = names.map((n, i) => {
    const v = given[i] ?? family.parameters[i].default;
    if (v === undefined) throw new TypeError(`${fn}: ${family.name} needs ${n}`);
    return v;
  });
  return named(distributionByName(family.name, ...values), family.name, names, values);
}

function readByName(
  fn: string,
  family: string,
  names: readonly string[],
  given: NamedParameters
): (number | ArrayLike<number> | undefined)[] {
  const lower = names.map((n) => n.toLowerCase());
  const out = names.map((): number | ArrayLike<number> | undefined => undefined);
  for (const [key, value] of Object.entries(given)) {
    const i = lower.indexOf(key.toLowerCase());
    if (i < 0) {
      throw new TypeError(`${fn}: ${family} has no parameter '${key}' (${names.join(', ')})`);
    }
    out[i] = value;
  }
  return out;
}
