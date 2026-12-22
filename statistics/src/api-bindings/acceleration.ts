import { lgammaScalar } from '@danielsimonjr/mathts-core/special';
// ---------------------------------------------------------------------------
// Threshold
// ---------------------------------------------------------------------------

/** Minimum element count for WASM acceleration. */
export const WASM_SORT_THRESHOLD = 16384;

// ---------------------------------------------------------------------------
// Pure-JS fallback implementations
// ---------------------------------------------------------------------------

/** NaN-last comparator matching the original `cmp_f64_nan_last`. */
export function cmpNanLast(a: number, b: number): number {
  if (a < b) return -1;
  if (a > b) return 1;
  if (a === b) return 0;
  // At least one is NaN.
  if (Number.isNaN(a) && Number.isNaN(b)) return 0;
  if (Number.isNaN(a)) return 1;
  return -1;
}

/** JS fallback: sort Float64Array in-place (NaN-last). Returns same array. */
export function sortF64JS(data: Float64Array): Float64Array {
  // Float64Array.prototype.sort uses locale-based comparison — we need a custom comparator.
  // Sort a copy of values as a regular Array so we can use a comparator, then write back.
  const arr = Array.from(data);
  arr.sort(cmpNanLast);
  for (let i = 0; i < arr.length; i++) data[i] = arr[i];
  return data;
}

/** JS fallback: return argsort permutation (NaN-last). */
export function argsortF64JS(data: Float64Array): Int32Array {
  const n = data.length;
  const indices = new Int32Array(n);
  for (let i = 0; i < n; i++) indices[i] = i;
  // Sort indices by data value.
  const arr = Array.from(indices);
  arr.sort((i, j) => cmpNanLast(data[i], data[j]));
  for (let k = 0; k < n; k++) indices[k] = arr[k];
  return indices;
}
/** JS fallback: lgamma(x) applied element-wise (`lgammaScalar`, the algorithm of the AS kernel, #1872). */
export function lgammaJS(xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i = 0; i < xs.length; i++) out[i] = lgammaScalar(xs[i]);
  return out;
}

/**
 * Element-count threshold above which we attempt the WASM Bessel kernels.
 */
export const WASM_SPECIAL_THRESHOLD = 1024;

/** The functions package supplies its opt-in WASM dispatchers when present. */
interface Acceleration {
  sort: typeof sortF64JS;
  argsort: typeof argsortF64JS;
  lgamma: typeof lgammaJS;

  erfc?: (x: Float64Array) => Float64Array | null;
  polyFit?: (xs: Float64Array, ys: Float64Array, degree: number) => Float64Array;
  polyFitWithOptions?: (...args: never[]) => unknown;
  polyFitThreshold: number;
}

/** Standalone imports always use the JS implementations. */
export const acceleration: Acceleration = {
  sort: sortF64JS,
  argsort: argsortF64JS,
  lgamma: lgammaJS,
  polyFitThreshold: Infinity,
};

/** Connect the host dispatchers without importing its WASM loader. */
export function registerStatisticsAcceleration(dispatch: Acceleration): void {
  Object.assign(acceleration, dispatch);
}
