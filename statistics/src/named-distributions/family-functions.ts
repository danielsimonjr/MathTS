/**
 * Factories that turn a {@link NamedFamily} into MATLAB-style functions: density, distribution
 * function, inverse, moments and random numbers, all with broadcasting.
 *
 * A parameter value outside the parameter space gives `NaN` at its position, as in MATLAB (one bad
 * entry of an array does not lose the others). A value that is not a number is a `TypeError`.
 *
 * @packageDocumentation
 */
import { type Distribution } from '../families/types.js';
import { type MatlabRandOptions } from '../random-generators/matlab-rng.js';
import {
  mapBroadcast,
  randomBroadcast,
  type NumericArg,
  type NumericResult,
} from './broadcasting.js';
import { parametersAreValid, type NamedFamily } from './family-definition.js';

/** Complete the parameters with their defaults. */
export function fillParameters(
  fn: string,
  family: NamedFamily,
  given: readonly unknown[]
): unknown[] {
  if (given.length > family.parameters.length) {
    throw new TypeError(
      `${fn}: ${family.name} has ${family.parameters.length} parameters, got ${given.length}`
    );
  }
  return family.parameters.map((p, i) => {
    const value = given[i] ?? p.default;
    if (value === undefined) throw new TypeError(`${fn}: parameter ${p.name} is required`);
    return value;
  });
}

/** A constructor that keeps the last object: a broadcast scalar parameter does not rebuild it. */
function cachedMaker(family: NamedFamily): (values: readonly number[]) => Distribution | null {
  let last: readonly number[] | undefined;
  let made: Distribution | null = null;
  return (values) => {
    if (!last || values.some((v, i) => !Object.is(v, last?.[i]))) {
      last = values;
      made = parametersAreValid(family, values) ? family.make(...values) : null;
    }
    return made;
  };
}

/** Whether `p` is in `[0, 1]`. */
export const isProbability = (p: number): boolean => p >= 0 && p <= 1;

const parameterNames = (family: NamedFamily): string[] => family.parameters.map((p) => p.name);

/** Evaluate one method of the family over broadcast `x` and parameters. */
export function evaluateFamily(
  fn: string,
  family: NamedFamily,
  method: 'pdf' | 'cdf' | 'sf' | 'quantile',
  x: unknown,
  params: readonly unknown[]
): NumericResult {
  const make = cachedMaker(family);
  return mapBroadcast(
    fn,
    [method === 'quantile' ? 'p' : 'x', ...parameterNames(family)],
    [x, ...fillParameters(fn, family, params)],
    // The `quantile` methods of the objects take a value outside of [0, 1] as the nearer end.
    (value, ...values) =>
      method === 'quantile' && !isProbability(value) ? NaN : (make(values)?.[method](value) ?? NaN)
  );
}

/** Split a trailing `'upper'` from the arguments of a distribution function. */
export function splitUpper(fn: string, args: readonly unknown[]): [readonly unknown[], boolean] {
  const last = args[args.length - 1];
  if (typeof last !== 'string') return [args, false];
  if (last !== 'upper') throw new TypeError(`${fn}: the only option is 'upper', got '${last}'`);
  return [args.slice(0, -1), true];
}

/** One draw from `dist`: its own sampler, or the inverse method; `NaN` without a distribution. */
export function drawFrom(dist: Distribution | null, gen: { random: () => number }): number {
  if (!dist) return NaN;
  const uniform = (): number => gen.random();
  return dist.sampleWith ? dist.sampleWith(uniform) : dist.quantile(uniform());
}

/** Draw variates of the family over broadcast parameters and a MATLAB size. */
export function drawFamily(
  fn: string,
  family: NamedFamily,
  params: readonly unknown[],
  size: readonly unknown[]
): NumericResult {
  const make = cachedMaker(family);
  return randomBroadcast(
    fn,
    parameterNames(family),
    fillParameters(fn, family, params),
    size,
    (gen, values) => (family.draw ? family.draw(gen, values) : drawFrom(make(values), gen))
  );
}

/** Mean and variance for broadcast parameters. */
export interface FamilyStatistics {
  /** Mean at each position. */
  mean: NumericResult;
  /** Variance at each position. */
  variance: NumericResult;
}

/** `fn(x, ...params)`: the density or mass. */
export function densityFunction(
  fn: string,
  family: () => NamedFamily
): (x: NumericArg, ...params: NumericArg[]) => NumericResult {
  return (x, ...params) => evaluateFamily(fn, family(), 'pdf', x, params);
}

/** `fn(x, ...params)` or `fn(x, ...params, 'upper')`: the distribution or the survival function. */
export function distributionFunction(
  fn: string,
  family: () => NamedFamily
): (x: NumericArg, ...params: (NumericArg | 'upper')[]) => NumericResult {
  return (x, ...args) => {
    const [params, upper] = splitUpper(fn, args);
    return evaluateFamily(fn, family(), upper ? 'sf' : 'cdf', x, params);
  };
}

/** `fn(p, ...params)`: the inverse distribution function. */
export function quantileFunction(
  fn: string,
  family: () => NamedFamily
): (p: NumericArg, ...params: NumericArg[]) => NumericResult {
  return (p, ...params) => evaluateFamily(fn, family(), 'quantile', p, params);
}

/** `fn(...params)`: mean and variance. */
export function statisticsFunction(
  fn: string,
  family: () => NamedFamily
): (...params: NumericArg[]) => FamilyStatistics {
  return (...params) => {
    const law = family();
    const names = parameterNames(law);
    const all = fillParameters(fn, law, params);
    const make = cachedMaker(law);
    return {
      mean: mapBroadcast(fn, names, all, (...v) => make(v)?.mean ?? NaN),
      variance: mapBroadcast(fn, names, all, (...v) => make(v)?.variance ?? NaN),
    };
  };
}

/** Trailing arguments of a random function: size and options (see {@link randomFunction}). */
export type RandomFunctionArg = NumericArg | MatlabRandOptions | string;

/**
 * `fn(...params, ...size, options?)`: random numbers. All parameters must be given when a size
 * follows. Without a size the result has the shape of the parameters, and is one number for
 * scalars.
 */
export function randomFunction(
  fn: string,
  family: () => NamedFamily
): (...args: RandomFunctionArg[]) => NumericResult {
  return (...args) => {
    const law = family();
    const n = law.parameters.length;
    return drawFamily(fn, law, args.slice(0, n), args.slice(n));
  };
}
