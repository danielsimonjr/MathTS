/**
 * The NumPy axis options (`axis`, `keepdims`, `where`, `initial`, `dtype`, `out`) of `sum`,
 * `mean`, `variance`, `std`, `min` and `max`. A call without these options keeps its own path.
 */
import {
  hasAxisOptions,
  reduceWithAxisOptions,
  type AxisReduceOptions,
  type AxisReductionSpec,
} from '@danielsimonjr/mathts-matrix/internal';

/** Data that an axis reduction accepts: numbers or exact scalars at any depth, or a matrix. */
export type AxisReductionInput = object | number;

/** The overloads that an axis-aware reduction adds to its own call signatures. */
export interface AxisReductionCall {
  /** Reduce over the axes that the options select. See {@link AxisReduceOptions}. */
  (data: AxisReductionInput, options: AxisReduceOptions): unknown;
  /** Reduce over one axis, with options. */
  (data: AxisReductionInput, axis: number, options: AxisReduceOptions): unknown;
}

const FLAGS: Readonly<Record<string, AxisReduceOptions>> = {
  omitnan: { nanFlag: 'omitnan' },
  includenan: { nanFlag: 'includenan' },
  all: { all: true },
  default: { outtype: 'default' },
  double: { outtype: 'double' },
  native: { outtype: 'native' },
};

/**
 * Merge a MATLAB flag string into an options object. Two values for one option are an error.
 *
 * @throws TypeError for a string that is no flag, or a flag that contradicts the options.
 */
function mergeFlag(fn: string, flag: string, opts: AxisReduceOptions): AxisReduceOptions {
  const extra = Object.hasOwn(FLAGS, flag) ? FLAGS[flag] : undefined;
  if (extra === undefined) {
    throw new TypeError(
      `${fn}: unknown flag "${flag}". Expected "omitnan", "includenan", "all", "default", ` +
        '"double", or "native".'
    );
  }
  for (const key of Object.keys(extra)) {
    if (Object.hasOwn(opts, key)) throw new TypeError(`${fn}: flag "${flag}" repeats "${key}"`);
  }
  return { ...opts, ...extra };
}

/** `sum(data, ...)` for a call with a MATLAB flag or an options object. */
export function sumWithOptions(
  sum: (leaves: unknown[]) => unknown,
  data: unknown,
  rest: readonly unknown[]
): unknown {
  let dim: unknown;
  let opts: AxisReduceOptions = {};
  for (const arg of rest) {
    if (typeof arg === 'string') opts = mergeFlag('sum', arg, opts);
    else if (arg === rest[0] && isDimension(arg)) dim = arg;
    else opts = { ...(arg as AxisReduceOptions) };
  }
  return reduceWithAxisOptions('sum', data, dim, opts, {
    reduce: (leaves) => sum(leaves),
    empty: 0,
    initial: true,
    dtype: 'sum',
    outtype: true,
  });
}

/** A number or a BigNumber: the positional dimension of a reduction. */
function isDimension(arg: unknown): boolean {
  return typeof arg === 'number' || (typeof arg === 'object' && arg?.constructor !== Object);
}

type Implementation = (...args: unknown[]) => unknown;

/**
 * Send the calls with an axis option of a typed signature table to the axis engine. Only the
 * rows whose last type is `Object` change.
 */
export function withAxisOptions<T extends object>(
  fn: string,
  signatures: T,
  spec: AxisReductionSpec
): T {
  const axisCall = (args: readonly unknown[]): unknown => {
    const opts = { ...(args[args.length - 1] as AxisReduceOptions) };
    let dim: unknown = args.length > 2 ? args[1] : undefined;
    if (typeof dim === 'string') {
      const norm = dim;
      dim = undefined;
      if (norm === 'unbiased' || norm === 'uncorrected' || norm === 'biased') {
        if (opts.normalization !== undefined && opts.normalization !== norm) {
          throw new TypeError(`${fn}: normalization '${norm}' and '${opts.normalization}'`);
        }
        opts.normalization = norm;
      } else {
        Object.assign(opts, mergeFlag(fn, norm, opts));
      }
    }
    return reduceWithAxisOptions(fn, args[0], dim, opts, spec);
  };
  const rows: Record<string, unknown> = {};
  for (const [key, impl] of Object.entries(signatures)) {
    if (!key.endsWith(', Object')) continue;
    const plain = impl as Implementation;
    rows[key] =
      plain.length === 2
        ? (a: unknown, opts: object): unknown =>
            hasAxisOptions(opts) ? axisCall([a, opts]) : plain(a, opts)
        : (a: unknown, b: unknown, opts: object): unknown =>
            hasAxisOptions(opts) ? axisCall([a, b, opts]) : plain(a, b, opts);
  }
  return { ...signatures, ...rows };
}
