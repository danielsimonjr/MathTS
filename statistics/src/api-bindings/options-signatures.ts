/**
 * The options signatures of `prod` and `cumsum`. They are added to the bound functions, not to
 * `createProd` and `createCumSum`: compat publishes those factories, and its signatures equal the
 * ones of mathjs.
 */
import type { TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { arraySize } from '@danielsimonjr/mathts-core/internal';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  cumulateWithAxisOptions,
  reduceWithAxisOptions,
  type AxisCumulateOptions,
  type AxisReduceOptions,
} from '@danielsimonjr/mathts-matrix/internal';

type Implementations = Record<string, (...args: never[]) => unknown>;

/** Collections: nested arrays and the matrix classes. */
type Collection = unknown[] | { create(data: unknown): unknown };

/** A positional dimension: a number or a BigNumber. */
type Dimension = number | { valueOf(): unknown };

/** Add signatures to a typed function. */
function extend(base: TypedFunction, name: string, added: Implementations): TypedFunction {
  const typed = factoryScope.typed as TypedFunction;
  return typed(name, base, added);
}

/**
 * `prod(A, options)` and `prod(A, dim, options)`: `axis`, `keepdims`, `where`, `initial`, `dtype`,
 * `out` and the NaN options. A slice without elements gives 1.
 */
export function withProdOptions(prod: TypedFunction): TypedFunction {
  const reduce = (data: unknown, dim: unknown, opts: AxisReduceOptions): unknown =>
    reduceWithAxisOptions('prod', data, dim, opts, {
      reduce: (leaves) => prod(leaves),
      empty: 1,
      initial: true,
      dtype: 'prod',
    });
  return extend(prod, 'prod', {
    'Array | Matrix, Object': (data: Collection, opts: AxisReduceOptions) =>
      reduce(data, undefined, opts),
    'Array | Matrix, number | BigNumber, Object': (
      data: Collection,
      dim: Dimension,
      opts: AxisReduceOptions
    ) => reduce(data, dim, opts),
  });
}

/**
 * `cumsum(A, options)` and `cumsum(A, dim, options)`: `axis`, `dtype`, `includeInitial`,
 * `skipNaN` and `out`. The default axis is 0. The result has the shape of `A`.
 *
 * `cumsum(A, dim)` also has the shape of `A`. The factory keeps the layout of mathjs 15.3.0, which
 * swaps axis `dim` and the next axis when more than two axes start at `dim`; compat uses the factory.
 */
export function withCumsumOptions(cumsum: TypedFunction): TypedFunction {
  const cumulate = (data: Collection, dim: unknown, opts: AxisCumulateOptions): unknown => {
    const result = cumulateWithAxisOptions('cumsum', data, dim, opts, 0, {
      scan: (line) => cumsum(line) as unknown[],
      op: 'sum',
    });
    // A Matrix gives a Matrix, unless the caller passed `out`.
    return Array.isArray(data) || opts.out !== undefined ? result : data.create(result);
  };
  const signatures = { ...cumsum.signatures } as Implementations;
  for (const key of Object.keys(signatures)) {
    if (!/^(?:Array|Matrix), ?(?:number|BigNumber)$/.test(key)) continue;
    const base = signatures[key] as (data: Collection, dim: Dimension) => unknown;
    signatures[key] = (data: Collection, dim: Dimension) => {
      const axis = Number(dim.valueOf());
      const rank = arraySize(data.valueOf() as unknown[]).length;
      return Number.isInteger(axis) && axis >= 0 && rank - axis > 2
        ? cumulate(data, axis, {})
        : base(data, dim);
    };
  }
  const typed = factoryScope.typed as TypedFunction;
  return typed('cumsum', {
    ...signatures,
    'Array | Matrix, Object': (data: Collection, opts: AxisCumulateOptions) =>
      cumulate(data, undefined, opts),
    'Array | Matrix, number | BigNumber, Object': (
      data: Collection,
      dim: Dimension,
      opts: AxisCumulateOptions
    ) => cumulate(data, dim, opts),
  });
}
