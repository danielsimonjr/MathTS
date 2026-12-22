/**
 * Import-free regular-grid N-D multilinear interpolation gather kernel (Wave 3.3).
 *
 * Pointer ABI over linear memory; caller owns all scratch buffers.
 */

/**
 * Evaluate N-D multilinear interpolation at `nQueries` points of dimension `dims`.
 *
 * - `gridsPtr`: concatenated strictly-increasing f64 grid coordinates for all axes
 * - `gridOffsetsPtr`: `dims` i32 element offsets into `gridsPtr` for each axis
 * - `gridLensPtr`: `dims` i32 lengths for each axis (each >= 2)
 * - `stridesPtr`: `dims` i32 row-major strides into `valsPtr`
 * - `valsPtr`: flattened C-order f64 grid values
 * - `queryPtr`: `nQueries × dims` row-major f64 query coordinates
 * - `outPtr`: `nQueries` f64 output buffer
 * - `locIdxPtr`: `dims` i32 scratch buffer for per-axis cell index
 * - `locFracPtr`: `dims` f64 scratch buffer for per-axis fractional offset
 *
 * @returns `0` on success, or the 0-based failing query index `+ 1` if any coordinate
 *   is out of bounds or NaN.
 */
export function interpn_linear_ptr(
  gridsPtr: usize,
  gridOffsetsPtr: usize,
  gridLensPtr: usize,
  stridesPtr: usize,
  valsPtr: usize,
  queryPtr: usize,
  outPtr: usize,
  dims: i32,
  nQueries: i32,
  locIdxPtr: usize,
  locFracPtr: usize
): i32 {
  const numCorners = 1 << dims;

  for (let q = 0; q < nQueries; q++) {
    const qBase = queryPtr + ((<usize>(q * dims)) << 3);

    // Binary-search each axis
    for (let d = 0; d < dims; d++) {
      const x = load<f64>(qBase + ((<usize>d) << 3));
      const gOff = load<i32>(gridOffsetsPtr + ((<usize>d) << 2));
      const gLen = load<i32>(gridLensPtr + ((<usize>d) << 2));
      const gBase = gridsPtr + ((<usize>gOff) << 3);
      const gMin = load<f64>(gBase);
      const gMax = load<f64>(gBase + ((<usize>(gLen - 1)) << 3));
      if (!(x >= gMin && x <= gMax)) {
        return q + 1;
      }
      let lo: i32 = 0;
      let hi: i32 = gLen - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (load<f64>(gBase + ((<usize>mid) << 3)) <= x) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      const xLo = load<f64>(gBase + ((<usize>lo) << 3));
      const xHi = load<f64>(gBase + ((<usize>(lo + 1)) << 3));
      const denom = xHi - xLo;
      const t: f64 = denom == 0.0 ? 0.0 : (x - xLo) / denom;
      store<i32>(locIdxPtr + ((<usize>d) << 2), lo);
      store<f64>(locFracPtr + ((<usize>d) << 3), t);
    }

    // Gather 2^dims corners
    let acc: f64 = 0.0;
    for (let corner = 0; corner < numCorners; corner++) {
      let weight: f64 = 1.0;
      let flatIndex: i32 = 0;
      for (let d = 0; d < dims; d++) {
        const bit = (corner >> d) & 1;
        const idx = load<i32>(locIdxPtr + ((<usize>d) << 2));
        const t = load<f64>(locFracPtr + ((<usize>d) << 3));
        const stride = load<i32>(stridesPtr + ((<usize>d) << 2));
        weight *= bit != 0 ? t : 1.0 - t;
        flatIndex += (idx + bit) * stride;
      }
      if (weight != 0.0) {
        acc += weight * load<f64>(valsPtr + ((<usize>flatIndex) << 3));
      }
    }
    store<f64>(outPtr + ((<usize>q) << 3), acc);
  }
  return 0;
}
