import { isDistribution } from './is-distribution.js';
import { type Distribution } from '../families/types.js';
import {
  type NumericArg,
  type NumericResult,
  mapBroadcast,
  randomBroadcast,
} from './broadcasting.js';
import { type NamedFamily, parametersAreValid } from './family-definition.js';
import {
  drawFamily,
  drawFrom,
  evaluateFamily,
  fillParameters,
  isProbability,
  splitUpper,
  type RandomFunctionArg,
} from './family-functions.js';
import { EXTENDED_FAMILIES } from './extended-family-names.js';
import { LATER_FAMILIES } from './family-names-1680.js';
import { MATLAB_FAMILIES } from './matlab-families.js';
import { SHAPE_FAMILIES } from './shape-family-names.js';

/** Every group of named families. A module with new families adds its record here. */
const FAMILY_GROUPS: readonly Readonly<Record<string, NamedFamily>>[] = [
  MATLAB_FAMILIES,
  SHAPE_FAMILIES,
  EXTENDED_FAMILIES,
  LATER_FAMILIES,
];

let familyIndex: Map<string, NamedFamily> | undefined;

/** Name without case, spaces, `-` and `_`. */
const normalizeName = (name: string): string => name.toLowerCase().replace(/[\s_-]/g, '');

/** Find a family by its name or an alias. */
export function findFamily(fn: string, name: string): NamedFamily {
  if (!familyIndex) {
    familyIndex = new Map();
    for (const group of FAMILY_GROUPS) {
      for (const family of Object.values(group)) {
        for (const key of [family.name, ...(family.aliases ?? [])]) {
          familyIndex.set(normalizeName(key), family);
        }
      }
    }
  }
  const family = familyIndex.get(normalizeName(name));
  if (!family) {
    // `pdf` and `cdf` reported a string as a wrong type before they took names.
    throw new TypeError(
      `${fn}: unknown distribution '${name}' (known: ${distributionNames().join(', ')})`
    );
  }
  return family;
}

/**
 * Names of the distributions that `cdf`, `pdf`, `icdf`, `randomFromDist` and `distributionByName`
 * accept, sorted.
 *
 * @example
 * ```ts
 * distributionNames().includes('Normal'); // true
 * ```
 */
export function distributionNames(): string[] {
  return FAMILY_GROUPS.flatMap((g) => Object.values(g).map((f) => f.name)).sort();
}

/**
 * Create a distribution object from its name and its MATLAB parameters.
 *
 * The case, spaces and `-` in the name do not matter, and the short MATLAB names work (`'norm'`,
 * `'gam'`, `'wbl'`). The parameters are those of MATLAB, so the second parameter of `'Gamma'` is
 * the scale, `'Exponential'` has its mean, and `'Weibull'` has the scale first.
 *
 * @param name - Name of the distribution
 * @param params - Parameters; MATLAB defaults apply to the absent ones
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * distributionByName('Gamma', 2, 3).mean; // 6
 * ```
 */
export function distributionByName(name: string, ...params: number[]): Distribution {
  const fn = 'distributionByName';
  if (typeof name !== 'string') throw new TypeError(`${fn}: name must be a string`);
  const family = findFamily(fn, name);
  const values = fillParameters(fn, family, params).map((v, i) => {
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: ${family.parameters[i].name} must be a number`);
    }
    return v;
  });
  if (!parametersAreValid(family, values)) {
    const shown = family.parameters.map((p, i) => `${p.name} = ${values[i]}`).join(', ');
    throw new RangeError(`${fn}: invalid parameters for ${family.name}: ${shown}`);
  }
  return family.make(...values);
}

/** `pdf(name, x, ...params)`. */
export function pdfByName(name: string, x: unknown, params: readonly unknown[]): NumericResult {
  return evaluateFamily('pdf', findFamily('pdf', name), 'pdf', x, params);
}

/** `cdf(name, x, ...params[, 'upper'])`. */
export function cdfByName(name: string, x: unknown, args: readonly unknown[]): NumericResult {
  const [params, upper] = splitUpper('cdf', args);
  return evaluateFamily('cdf', findFamily('cdf', name), upper ? 'sf' : 'cdf', x, params);
}

/**
 * Inverse distribution function of a distribution object, or of a distribution given by its name
 * and MATLAB parameters (MATLAB `icdf`).
 *
 * @param dist - Distribution object, or a name for {@link distributionByName}
 * @param p - Probabilities: a number, an array or a matrix
 * @param params - Parameters of the named distribution; they broadcast with `p`
 * @returns The quantiles in the shape of the broadcast arguments; `NaN` for `p` outside `[0, 1]`
 *
 * @example
 * ```ts
 * icdf('Normal', 0.975, 0, 1); // 1.959963984540054
 * icdf(exponentialDist(1), [0, 0.5]); // [0, 0.6931471805599453]
 * ```
 */
export function icdf(
  dist: Distribution | string,
  p: NumericArg,
  ...params: NumericArg[]
): NumericResult {
  if (typeof dist === 'string') {
    return evaluateFamily('icdf', findFamily('icdf', dist), 'quantile', p, params);
  }
  if (!isDistribution(dist)) {
    throw new TypeError('icdf: first argument must be a Distribution object or a name');
  }
  if (params.length > 0) throw new TypeError('icdf: a Distribution object takes no parameters');
  return mapBroadcast('icdf', ['p'], [p], (v) => (isProbability(v) ? dist.quantile(v) : NaN));
}

/**
 * Random numbers from a distribution object, or from a distribution given by its name and MATLAB
 * parameters (MATLAB `random`; the name `random` is the mathjs generator).
 *
 * The size arguments, the column-major order and the random stream are those of `rand`: the global
 * stream of `rng`, or the `{ stream }` or `{ seed }` option.
 *
 * @param dist - Distribution object, or a name for {@link distributionByName}
 * @param args - Parameters of the named distribution (all of them), then the size, then options
 * @returns One number, or a nested array
 *
 * @example
 * ```ts
 * randomFromDist('Normal', 10, 2, 1, 3, { seed: 1 }); // 1 x 3 array
 * randomFromDist(normalDist(10, 2), [4, 1]); // 4 x 1 array
 * ```
 */
export function randomFromDist(
  dist: Distribution | string,
  ...args: RandomFunctionArg[]
): NumericResult {
  const fn = 'randomFromDist';
  if (typeof dist === 'string') {
    const family = findFamily(fn, dist);
    const n = family.parameters.length;
    return drawFamily(fn, family, args.slice(0, n), args.slice(n));
  }
  if (!isDistribution(dist)) {
    throw new TypeError(`${fn}: first argument must be a Distribution object or a name`);
  }
  return randomBroadcast(fn, [], [], args, (gen) => drawFrom(dist, gen));
}
