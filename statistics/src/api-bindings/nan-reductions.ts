import { median } from './bindings.js';
import {
  axisData,
  finiteNumbers,
  hasAxisOptions,
  reduceNumericMatrix,
  reduceWithAxisOptions,
  type AxisReduceOptions,
  type NumericVectorInput,
} from '@danielsimonjr/mathts-matrix/internal';

/** Options of {@link nanmedian}. NaN is always left out, so the NaN flags are not options. */
export type NanMedianOptions = Pick<
  AxisReduceOptions,
  'axis' | 'keepdims' | 'where' | 'dtype' | 'out' | 'all' | 'vecdim'
>;

/**
 * `median` with NaN omitted (`numpy.nanmedian`). A `dim` reduces along that axis; the options
 * `axis`, `keepdims`, `where`, `dtype` and `out` work as in `median`. An all-NaN slice gives NaN.
 *
 * @example nanmedian([[1, NaN], [3, 4]], { axis: 1, keepdims: true }) // [[1], [3.5]]
 */
export function nanmedian(x: object | number, options: NanMedianOptions): unknown;
export function nanmedian(x: object | number, dim: number, options: NanMedianOptions): unknown;
export function nanmedian(x: NumericVectorInput | number[][], dim?: number): number | number[];
export function nanmedian(
  x: object | number,
  dimOrOptions?: number | NanMedianOptions,
  options?: NanMedianOptions
): unknown {
  const byOptions = dimOrOptions !== null && typeof dimOrOptions === 'object';
  // The plain `dim` path reads a vector or a matrix; the axis engine takes more dimensions.
  const deep = typeof dimOrOptions === 'number' && axisData('nanmedian', x).shape.length > 2;
  const opts = byOptions ? dimOrOptions : (options ?? (deep ? {} : undefined));
  const dim = byOptions ? undefined : dimOrOptions;
  if (opts !== null && typeof opts === 'object') {
    if (!deep && !hasAxisOptions(opts) && !('all' in opts) && !('vecdim' in opts)) {
      const [key] = Object.keys(opts);
      if (key !== undefined) throw new TypeError(`nanmedian: unknown option "${key}"`);
    }
    for (const key of ['skipNaN', 'skipna', 'nanFlag']) {
      if (key in opts) throw new TypeError(`nanmedian: unknown option "${key}"`);
    }
    return reduceWithAxisOptions(
      'nanmedian',
      x,
      dim,
      { ...opts, skipNaN: true },
      { reduce: (leaves) => median(leaves as number[]), empty: NaN, dtype: 'float' }
    );
  }
  if (dim === undefined) {
    // Rows and matrices are flattened, so that a NaN inside a row is left out too.
    let flat: unknown = x;
    if (Array.isArray(x)) flat = x.flat(Infinity);
    else if (!ArrayBuffer.isView(x)) flat = axisData('nanmedian', x).data;
    const data = finiteNumbers(flat as ArrayLike<number>, true);
    if (data.length === 0) return NaN;
    return median(data);
  }
  return reduceNumericMatrix(x, dim, true, (xs) => {
    const data = finiteNumbers(xs, true);
    if (data.length === 0) return NaN;
    return median(data) as number;
  });
}
