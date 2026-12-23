import { Unit, isUnit, type UnitInstance } from '@danielsimonjr/mathts-core';
import { type Distribution, type SampleWithRng, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { withLocScale } from '../family-core/distribution-builder.js';
import { isDistribution } from '../../named-distributions/is-distribution.js';

/** The law of a quantity: {@link quantityDist}. */
export interface QuantityDistribution {
  /** Law of the number in the unit `unit`. */
  readonly distribution: Distribution;
  /** Unit of the random quantity. */
  readonly unit: string;
  /** Density at a quantity, in the reciprocal unit; a plain probability for a discrete law. */
  pdf: (x: UnitInstance) => UnitInstance | number;
  /** `P(X <= x)`. */
  cdf: (x: UnitInstance) => number;
  /** `P(X > x)`. */
  sf: (x: UnitInstance) => number;
  /** Quantile as a quantity. */
  quantile: (p: number) => UnitInstance;
  /** Mean as a quantity. */
  readonly mean: UnitInstance;
  /** Median as a quantity. */
  median: () => UnitInstance;
  /** Mode as a quantity. */
  readonly mode: UnitInstance;
  /** Standard deviation as a quantity. */
  readonly std: UnitInstance;
  /** Variance, in the squared unit. */
  readonly variance: UnitInstance;
  /** The same law in another unit of the same dimension. */
  to: (unit: string) => QuantityDistribution;
  /** One random quantity, or an array of `n`, with a uniform source or a `Generator`. */
  sampleWith: {
    (rng: SampleWithRng): UnitInstance;
    (rng: SampleWithRng, n: number): UnitInstance[];
  };
}

const isQuantity = (x: unknown): x is UnitInstance => isUnit(x);

/** `value` times a power of the unit. */
function inPower(fn: string, value: f64, unit: string, power: number): UnitInstance {
  const q: unknown = new Unit(1, unit).pow(power);
  const out: unknown = isQuantity(q) ? q.multiply(value) : value;
  if (!isQuantity(out)) throw new RangeError(`${fn}: the unit '${unit}' has no dimension`);
  return out;
}

/**
 * Distribution of a quantity: a number with the law `distribution`, in the unit `unit`.
 * Wolfram: `QuantityDistribution[dist, unit]`.
 *
 * The arguments of `pdf`, `cdf` and `sf` can have any unit of the same dimension. A temperature
 * must be in kelvin: a unit with an offset, as `degC`, has no meaning for a standard deviation.
 *
 * @param distribution - Law of the number
 * @param unit - Name of a unit, for example `'cm'` or `'m/s'`
 * @returns A {@link QuantityDistribution}
 *
 * @example
 * ```ts
 * const height = quantityDist(normalDist(170, 10), 'cm');
 * height.cdf(new Unit(1.7, 'm')); // 0.5
 * height.mean.toNumeric('m'); // 1.7
 * ```
 */
export function quantityDist(distribution: Distribution, unit: string): QuantityDistribution {
  const fn = 'quantityDist';
  _noIgnoredOptions(fn, arguments, 2);
  if (!isDistribution(distribution))
    throw new TypeError(`${fn}: distribution must be a Distribution`);
  if (typeof unit !== 'string') throw new TypeError(`${fn}: unit must be a string`);
  const one = new Unit(1, unit);
  if (Number(new Unit(0, unit).toSI().toNumeric()) !== 0) {
    throw new RangeError(`${fn}: the unit '${unit}' has an offset; use an absolute unit`);
  }
  const d = distribution;
  const quantity = (v: f64): UnitInstance => new Unit(v, unit);
  const number = (x: UnitInstance): f64 => {
    if (!isQuantity(x)) throw new TypeError(`${fn}: the argument must be a quantity (a Unit)`);
    if (!one.equalBase(x))
      throw new RangeError(`${fn}: the argument must have the dimension of '${unit}'`);
    return Number(x.toNumeric(unit));
  };
  function sampleWith(rng: SampleWithRng): UnitInstance;
  function sampleWith(rng: SampleWithRng, n: number): UnitInstance[];
  function sampleWith(rng: SampleWithRng, n?: number): UnitInstance | UnitInstance[] {
    if (typeof d.sampleWith !== 'function') throw new TypeError(`${fn}: the law has no sampleWith`);
    return n === undefined
      ? quantity(d.sampleWith(rng))
      : Array.from(d.sampleWith(rng, n), (v) => quantity(v));
  }
  return {
    distribution: d,
    unit,
    pdf: (x) => {
      const f = d.pdf(number(x));
      return d.kind === 'discrete' ? f : inPower(fn, f, unit, -1);
    },
    cdf: (x) => d.cdf(number(x)),
    sf: (x) => d.sf(number(x)),
    quantile: (p) => quantity(d.quantile(p)),
    mean: quantity(d.mean),
    median: () => quantity(d.median()),
    mode: quantity(d.mode),
    std: quantity(d.std),
    variance: inPower(fn, d.variance, unit, 2),
    to: (other) => {
      const factor = Number(one.toNumeric(other));
      return quantityDist(withLocScale(d, 0, factor), other);
    },
    sampleWith,
  };
}
