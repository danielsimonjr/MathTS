/**
 * Matrix Operations for AssemblyScript
 *
 * Dense matrix operations using flat Float64Array storage.
 * Row-major order: element at (i,j) is at index i*cols + j
 *
 * Note: AssemblyScript doesn't support classes with complex patterns,
 * so we use pure functions with explicit dimensions.
 */

import { f64Add, f64Div, f64Max, f64Min, f64Mul, f64Sub } from './f64-buffer';
import {
  checkedMul,
  checkIdx,
  checkLen,
  checkMemRange,
  failBounds,
} from './bounds';

// =============================================================================
// Matrix Creation
// =============================================================================

/**
 * Create a matrix filled with zeros
 */
export function matrix_zeros(rows: i32, cols: i32): Float64Array {
  return new Float64Array(checkedMul(rows, cols));
}

/**
 * Create a matrix filled with ones
 */
export function matrix_ones(rows: i32, cols: i32): Float64Array {
  const len = checkedMul(rows, cols);
  const data = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    unchecked((data[i] = 1.0));
  }
  return data;
}

/**
 * Create a matrix filled with a specific value
 */
export function matrix_fill(rows: i32, cols: i32, value: f64): Float64Array {
  const len = checkedMul(rows, cols);
  const data = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    unchecked((data[i] = value));
  }
  return data;
}

/**
 * Create an identity matrix
 */
export function matrix_identity(n: i32): Float64Array {
  const len = checkedMul(n, n);
  const data = new Float64Array(len);
  for (let i = 0; i < n; i++) {
    unchecked((data[i * n + i] = 1.0));
  }
  return data;
}

/**
 * Create a diagonal matrix from array of values
 */
export function matrix_diag(values: Float64Array): Float64Array {
  const n = values.length;
  const data = new Float64Array(checkedMul(n, n));
  for (let i = 0; i < n; i++) {
    unchecked((data[i * n + i] = unchecked(values[i])));
  }
  return data;
}

// =============================================================================
// Element Access
// =============================================================================

/**
 * Get element at (row, col)
 */
export function matrix_get(data: Float64Array, cols: i32, row: i32, col: i32): f64 {
  if (cols <= 0 || row < 0 || col < 0 || col >= cols) failBounds();
  const idx = checkIdx((<i64>row) * (<i64>cols) + (<i64>col), data.length);
  return unchecked(data[idx]);
}

/**
 * Set element at (row, col)
 */
export function matrix_set(data: Float64Array, cols: i32, row: i32, col: i32, value: f64): void {
  if (cols <= 0 || row < 0 || col < 0 || col >= cols) failBounds();
  const idx = checkIdx((<i64>row) * (<i64>cols) + (<i64>col), data.length);
  unchecked((data[idx] = value));
}

/**
 * Get a row as a new array
 */
export function matrix_get_row(data: Float64Array, cols: i32, row: i32): Float64Array {
  if (row < 0 || cols < 0) failBounds();
  const start = checkedMul(row, cols);
  if ((<i64>start) + (<i64>cols) > (<i64>data.length)) failBounds();
  const result = new Float64Array(cols);
  for (let j = 0; j < cols; j++) {
    unchecked((result[j] = unchecked(data[start + j])));
  }
  return result;
}

/**
 * Get a column as a new array
 */
export function matrix_get_col(data: Float64Array, rows: i32, cols: i32, col: i32): Float64Array {
  checkLen(data.length, checkedMul(rows, cols));
  if (rows > 0 && (col < 0 || col >= cols)) failBounds();
  const result = new Float64Array(rows);
  for (let i = 0; i < rows; i++) {
    unchecked((result[i] = unchecked(data[i * cols + col])));
  }
  return result;
}

/**
 * Get diagonal elements
 */
export function matrix_get_diag(data: Float64Array, rows: i32, cols: i32): Float64Array {
  checkLen(data.length, checkedMul(rows, cols));
  const n = min(rows, cols);
  const result = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    unchecked((result[i] = unchecked(data[i * cols + i])));
  }
  return result;
}

// =============================================================================
// Matrix Arithmetic
// =============================================================================

/**
 * Matrix addition: C = A + B
 */
export function matrix_add(a: Float64Array, b: Float64Array, result: Float64Array): void {
  f64Add(a, b, result);
}

/**
 * Matrix subtraction: C = A - B
 */
export function matrix_sub(a: Float64Array, b: Float64Array, result: Float64Array): void {
  f64Sub(a, b, result);
}

/**
 * Element-wise multiplication (Hadamard product): C = A .* B
 */
export function matrix_mul_elementwise(
  a: Float64Array,
  b: Float64Array,
  result: Float64Array
): void {
  f64Mul(a, b, result);
}

/**
 * Element-wise division: C = A ./ B
 */
export function matrix_div_elementwise(
  a: Float64Array,
  b: Float64Array,
  result: Float64Array
): void {
  f64Div(a, b, result);
}

/**
 * Scalar multiplication: C = A * scalar
 */
export function matrix_scale(a: Float64Array, scalar: f64, result: Float64Array): void {
  const len = min(a.length, result.length);
  for (let i = 0; i < len; i++) {
    unchecked((result[i] = unchecked(a[i]) * scalar));
  }
}

/**
 * Scalar addition: C = A + scalar
 */
export function matrix_add_scalar(a: Float64Array, scalar: f64, result: Float64Array): void {
  const len = min(a.length, result.length);
  for (let i = 0; i < len; i++) {
    unchecked((result[i] = unchecked(a[i]) + scalar));
  }
}

/**
 * Negate matrix: C = -A
 */
export function matrix_neg(a: Float64Array, result: Float64Array): void {
  const len = min(a.length, result.length);
  for (let i = 0; i < len; i++) {
    unchecked((result[i] = -unchecked(a[i])));
  }
}

// =============================================================================
// Matrix Multiplication
// =============================================================================

/**
 * Matrix multiplication: C = A * B
 * A is (aRows x aCols), B is (aCols x bCols), C is (aRows x bCols)
 *
 * Uses naive O(n^3) algorithm - suitable for SIMD optimization
 */
export function matrix_multiply(
  a: Float64Array,
  aRows: i32,
  aCols: i32,
  b: Float64Array,
  bCols: i32,
  result: Float64Array
): void {
  checkLen(a.length, checkedMul(aRows, aCols));
  checkLen(b.length, checkedMul(aCols, bCols));
  const resultLen = checkedMul(aRows, bCols);
  checkLen(result.length, resultLen);
  for (let i = 0; i < resultLen; i++) {
    unchecked((result[i] = 0.0));
  }

  // Naive matmul with good cache access pattern
  for (let i = 0; i < aRows; i++) {
    for (let k = 0; k < aCols; k++) {
      const aik = unchecked(a[i * aCols + k]);
      for (let j = 0; j < bCols; j++) {
        unchecked((result[i * bCols + j] += aik * unchecked(b[k * bCols + j])));
      }
    }
  }
}

// Cache-blocking & packing constants for `matrix_multiply_simd_ptr`.
// 4x4 register-blocked f64x2 microkernel (8 v128 accumulators -> 12 live XMM regs, zero spills).
// PACK_B holds up to KC x NC packed in contiguous (KC x 4) micro-panels (64 KiB, fits L2).
// PACK_A holds one 4 x KC strip interleaved per k (4 KiB, fits L1, reused across NC/4=16 panels).
// Both live in static zero-initialized memory (stripped by wasm-opt; untouched by heap_reset).
const GEMM_KC: i32 = 128;
const GEMM_NC: i32 = 64;
const GEMM_PACK_B_PTR: usize = memory.data(GEMM_KC * GEMM_NC * 8);
const GEMM_PACK_A_PTR: usize = memory.data(4 * GEMM_KC * 8);

/** Pack B[k0..k0+kc, j0..j0+nc] into contiguous (kc x 4) micro-panels at GEMM_PACK_B_PTR. */
@inline
function packBPanel(
  bPtr: usize,
  bCols: i32,
  k0: i32,
  kc: i32,
  j0: i32,
  nc: i32
): void {
  const bStride: usize = (<usize>bCols) << 3;
  const bBase: usize = bPtr + (<usize>k0) * bStride + ((<usize>j0) << 3);
  let dst: usize = GEMM_PACK_B_PTR;
  let j: i32 = 0;
  for (; j + 3 < nc; j += 4) {
    let src: usize = bBase + ((<usize>j) << 3);
    for (let k: i32 = 0; k < kc; k++) {
      v128.store(dst, v128.load(src));
      v128.store(dst + 16, v128.load(src + 16));
      src += bStride;
      dst += 32;
    }
  }
  const rem: i32 = nc - j;
  if (rem > 0) {
    let src: usize = bBase + ((<usize>j) << 3);
    for (let k: i32 = 0; k < kc; k++) {
      store<f64>(dst, load<f64>(src));
      store<f64>(dst + 8, rem > 1 ? load<f64>(src + 8) : 0.0);
      store<f64>(dst + 16, rem > 2 ? load<f64>(src + 16) : 0.0);
      store<f64>(dst + 24, 0.0);
      src += bStride;
      dst += 32;
    }
  }
}

/** Pack 4 rows of A[i..i+3, k0..k0+kc] interleaved per k at GEMM_PACK_A_PTR. */
@inline
function packAStrip4(
  aPtr: usize,
  aCols: i32,
  i: i32,
  k0: i32,
  kc: i32
): void {
  const aStride: usize = (<usize>aCols) << 3;
  const r0: usize = aPtr + (<usize>i) * aStride + ((<usize>k0) << 3);
  const r1: usize = r0 + aStride;
  const r2: usize = r1 + aStride;
  const r3: usize = r2 + aStride;
  let dst: usize = GEMM_PACK_A_PTR;
  for (let k: i32 = 0; k < kc; k++) {
    const off: usize = (<usize>k) << 3;
    store<f64>(dst, load<f64>(r0 + off));
    store<f64>(dst + 8, load<f64>(r1 + off));
    store<f64>(dst + 16, load<f64>(r2 + off));
    store<f64>(dst + 24, load<f64>(r3 + off));
    dst += 32;
  }
}

/** 4x4 register-blocked f64x2 microkernel (accumulates in ascending k order). */
@inline
function gemmMicro4x4(
  kc: i32,
  packBPanel: usize,
  cPtr: usize,
  cStride: usize,
  jCols: i32,
  firstK: bool
): void {
  const cRow0: usize = cPtr;
  const cRow1: usize = cRow0 + cStride;
  const cRow2: usize = cRow1 + cStride;
  const cRow3: usize = cRow2 + cStride;

  let c00: v128;
  let c01: v128;
  let c10: v128;
  let c11: v128;
  let c20: v128;
  let c21: v128;
  let c30: v128;
  let c31: v128;

  if (firstK) {
    const z = f64x2.splat(0.0);
    c00 = z; c01 = z;
    c10 = z; c11 = z;
    c20 = z; c21 = z;
    c30 = z; c31 = z;
  } else if (jCols == 4) {
    c00 = v128.load(cRow0); c01 = v128.load(cRow0 + 16);
    c10 = v128.load(cRow1); c11 = v128.load(cRow1 + 16);
    c20 = v128.load(cRow2); c21 = v128.load(cRow2 + 16);
    c30 = v128.load(cRow3); c31 = v128.load(cRow3 + 16);
  } else if (jCols == 3) {
    c00 = v128.load(cRow0); c01 = f64x2(load<f64>(cRow0 + 16), 0.0);
    c10 = v128.load(cRow1); c11 = f64x2(load<f64>(cRow1 + 16), 0.0);
    c20 = v128.load(cRow2); c21 = f64x2(load<f64>(cRow2 + 16), 0.0);
    c30 = v128.load(cRow3); c31 = f64x2(load<f64>(cRow3 + 16), 0.0);
  } else if (jCols == 2) {
    const z = f64x2.splat(0.0);
    c00 = v128.load(cRow0); c01 = z;
    c10 = v128.load(cRow1); c11 = z;
    c20 = v128.load(cRow2); c21 = z;
    c30 = v128.load(cRow3); c31 = z;
  } else {
    const z = f64x2.splat(0.0);
    c00 = f64x2(load<f64>(cRow0), 0.0); c01 = z;
    c10 = f64x2(load<f64>(cRow1), 0.0); c11 = z;
    c20 = f64x2(load<f64>(cRow2), 0.0); c21 = z;
    c30 = f64x2(load<f64>(cRow3), 0.0); c31 = z;
  }

  let ap: usize = GEMM_PACK_A_PTR;
  let bp: usize = packBPanel;
  const apEnd2: usize = ap + ((<usize>(kc & ~1)) << 5);
  while (ap < apEnd2) {
    let b0 = v128.load(bp);
    let b1 = v128.load(bp + 16);
    let a = v128.load64_splat(ap);
    c00 = f64x2.add(c00, f64x2.mul(a, b0));
    c01 = f64x2.add(c01, f64x2.mul(a, b1));
    a = v128.load64_splat(ap + 8);
    c10 = f64x2.add(c10, f64x2.mul(a, b0));
    c11 = f64x2.add(c11, f64x2.mul(a, b1));
    a = v128.load64_splat(ap + 16);
    c20 = f64x2.add(c20, f64x2.mul(a, b0));
    c21 = f64x2.add(c21, f64x2.mul(a, b1));
    a = v128.load64_splat(ap + 24);
    c30 = f64x2.add(c30, f64x2.mul(a, b0));
    c31 = f64x2.add(c31, f64x2.mul(a, b1));

    b0 = v128.load(bp + 32);
    b1 = v128.load(bp + 48);
    a = v128.load64_splat(ap + 32);
    c00 = f64x2.add(c00, f64x2.mul(a, b0));
    c01 = f64x2.add(c01, f64x2.mul(a, b1));
    a = v128.load64_splat(ap + 40);
    c10 = f64x2.add(c10, f64x2.mul(a, b0));
    c11 = f64x2.add(c11, f64x2.mul(a, b1));
    a = v128.load64_splat(ap + 48);
    c20 = f64x2.add(c20, f64x2.mul(a, b0));
    c21 = f64x2.add(c21, f64x2.mul(a, b1));
    a = v128.load64_splat(ap + 56);
    c30 = f64x2.add(c30, f64x2.mul(a, b0));
    c31 = f64x2.add(c31, f64x2.mul(a, b1));

    ap += 64;
    bp += 64;
  }
  if ((kc & 1) != 0) {
    const b0 = v128.load(bp);
    const b1 = v128.load(bp + 16);
    let a = v128.load64_splat(ap);
    c00 = f64x2.add(c00, f64x2.mul(a, b0));
    c01 = f64x2.add(c01, f64x2.mul(a, b1));
    a = v128.load64_splat(ap + 8);
    c10 = f64x2.add(c10, f64x2.mul(a, b0));
    c11 = f64x2.add(c11, f64x2.mul(a, b1));
    a = v128.load64_splat(ap + 16);
    c20 = f64x2.add(c20, f64x2.mul(a, b0));
    c21 = f64x2.add(c21, f64x2.mul(a, b1));
    a = v128.load64_splat(ap + 24);
    c30 = f64x2.add(c30, f64x2.mul(a, b0));
    c31 = f64x2.add(c31, f64x2.mul(a, b1));
  }

  if (jCols == 4) {
    v128.store(cRow0, c00); v128.store(cRow0 + 16, c01);
    v128.store(cRow1, c10); v128.store(cRow1 + 16, c11);
    v128.store(cRow2, c20); v128.store(cRow2 + 16, c21);
    v128.store(cRow3, c30); v128.store(cRow3 + 16, c31);
  } else if (jCols == 3) {
    v128.store(cRow0, c00); store<f64>(cRow0 + 16, f64x2.extract_lane(c01, 0));
    v128.store(cRow1, c10); store<f64>(cRow1 + 16, f64x2.extract_lane(c11, 0));
    v128.store(cRow2, c20); store<f64>(cRow2 + 16, f64x2.extract_lane(c21, 0));
    v128.store(cRow3, c30); store<f64>(cRow3 + 16, f64x2.extract_lane(c31, 0));
  } else if (jCols == 2) {
    v128.store(cRow0, c00);
    v128.store(cRow1, c10);
    v128.store(cRow2, c20);
    v128.store(cRow3, c30);
  } else {
    store<f64>(cRow0, f64x2.extract_lane(c00, 0));
    store<f64>(cRow1, f64x2.extract_lane(c10, 0));
    store<f64>(cRow2, f64x2.extract_lane(c20, 0));
    store<f64>(cRow3, f64x2.extract_lane(c30, 0));
  }
}

/** 1x4 f64x2 microkernel for trailing rows (< 4 remaining). */
@inline
function gemmMicro1x4(
  aRow: usize,
  kc: i32,
  packBPanel: usize,
  cRow: usize,
  jCols: i32,
  firstK: bool
): void {
  let c0: v128;
  let c1: v128;
  if (firstK) {
    const z = f64x2.splat(0.0);
    c0 = z; c1 = z;
  } else if (jCols == 4) {
    c0 = v128.load(cRow); c1 = v128.load(cRow + 16);
  } else if (jCols == 3) {
    c0 = v128.load(cRow); c1 = f64x2(load<f64>(cRow + 16), 0.0);
  } else if (jCols == 2) {
    c0 = v128.load(cRow); c1 = f64x2.splat(0.0);
  } else {
    c0 = f64x2(load<f64>(cRow), 0.0); c1 = f64x2.splat(0.0);
  }

  let ap: usize = aRow;
  let bp: usize = packBPanel;
  for (let k: i32 = 0; k < kc; k++) {
    const av = v128.load64_splat(ap);
    c0 = f64x2.add(c0, f64x2.mul(av, v128.load(bp)));
    c1 = f64x2.add(c1, f64x2.mul(av, v128.load(bp + 16)));
    ap += 8;
    bp += 32;
  }

  if (jCols == 4) {
    v128.store(cRow, c0); v128.store(cRow + 16, c1);
  } else if (jCols == 3) {
    v128.store(cRow, c0); store<f64>(cRow + 16, f64x2.extract_lane(c1, 0));
  } else if (jCols == 2) {
    v128.store(cRow, c0);
  } else {
    store<f64>(cRow, f64x2.extract_lane(c0, 0));
  }
}

/**
 * SIMD matrix multiplication over raw linear memory (pointer ABI): C = A * B.
 * A is (aRows x aCols) at aPtr, B is (aCols x bCols) at bPtr, C is (aRows x bCols) at cPtr;
 * all row-major f64. Cache-tiled (KC x NC) with contiguous B/A packing and a 4x4 f64x2
 * register-blocked microkernel. Preserves exact ascending-k accumulation order.
 * Caller owns the buffers; nothing is allocated on the heap here.
 */
export function matrix_multiply_simd_ptr(
  aPtr: usize,
  aRows: i32,
  aCols: i32,
  bPtr: usize,
  bCols: i32,
  cPtr: usize
): void {
  const aLen = checkedMul(aRows, aCols);
  const bLen = checkedMul(aCols, bCols);
  const clen = checkedMul(aRows, bCols);
  checkMemRange(aPtr, aLen, 3);
  checkMemRange(bPtr, bLen, 3);
  checkMemRange(cPtr, clen, 3);
  const c0: u64 = <u64>cPtr;
  const c1: u64 = c0 + ((<u64>clen) << 3);
  if (c0 < (<u64>aPtr) + ((<u64>aLen) << 3) && (<u64>aPtr) < c1 && aLen > 0 && clen > 0) failBounds();
  if (c0 < (<u64>bPtr) + ((<u64>bLen) << 3) && (<u64>bPtr) < c1 && bLen > 0 && clen > 0) failBounds();

  if (clen == 0) return;
  if (aCols == 0) {
    memory.fill(cPtr, 0, (<usize>clen) << 3);
    return;
  }

  const aStride: usize = (<usize>aCols) << 3;
  const cStride: usize = (<usize>bCols) << 3;
  const iMain: i32 = aRows & ~3;

  for (let j0: i32 = 0; j0 < bCols; j0 += GEMM_NC) {
    const nc: i32 = min(GEMM_NC, bCols - j0);
    for (let k0: i32 = 0; k0 < aCols; k0 += GEMM_KC) {
      const kc: i32 = min(GEMM_KC, aCols - k0);
      const firstK: bool = k0 == 0;
      const panelBytes: usize = (<usize>kc) << 5; // kc * 4 * 8 bytes

      packBPanel(bPtr, bCols, k0, kc, j0, nc);

      for (let i: i32 = 0; i < iMain; i += 4) {
        packAStrip4(aPtr, aCols, i, k0, kc);
        const cRowBase: usize = cPtr + (<usize>i) * cStride + ((<usize>j0) << 3);
        let bp: usize = GEMM_PACK_B_PTR;
        for (let jr: i32 = 0; jr < nc; jr += 4) {
          const jCols: i32 = min(4, nc - jr);
          gemmMicro4x4(kc, bp, cRowBase + ((<usize>jr) << 3), cStride, jCols, firstK);
          bp += panelBytes;
        }
      }

      for (let i: i32 = iMain; i < aRows; i++) {
        const aRow: usize = aPtr + (<usize>i) * aStride + ((<usize>k0) << 3);
        const cRowBase: usize = cPtr + (<usize>i) * cStride + ((<usize>j0) << 3);
        let bp: usize = GEMM_PACK_B_PTR;
        for (let jr: i32 = 0; jr < nc; jr += 4) {
          const jCols: i32 = min(4, nc - jr);
          gemmMicro1x4(aRow, kc, bp, cRowBase + ((<usize>jr) << 3), jCols, firstK);
          bp += panelBytes;
        }
      }
    }
  }
}

/**
 * Matrix-vector multiplication: y = A * x
 * A is (rows x cols), x is (cols), y is (rows)
 */
export function matrix_vector_multiply(
  a: Float64Array,
  rows: i32,
  cols: i32,
  x: Float64Array,
  result: Float64Array
): void {
  checkLen(a.length, checkedMul(rows, cols));
  checkLen(x.length, cols);
  checkLen(result.length, rows);
  for (let i = 0; i < rows; i++) {
    let sum: f64 = 0.0;
    const offset = i * cols;
    for (let j = 0; j < cols; j++) {
      sum += unchecked(a[offset + j]) * unchecked(x[j]);
    }
    unchecked((result[i] = sum));
  }
}

/**
 * Vector-matrix multiplication: y = x^T * A
 * x is (rows), A is (rows x cols), y is (cols)
 */
export function vector_matrix_multiply(
  x: Float64Array,
  a: Float64Array,
  rows: i32,
  cols: i32,
  result: Float64Array
): void {
  checkLen(a.length, checkedMul(rows, cols));
  checkLen(x.length, rows);
  checkLen(result.length, cols);
  // Clear result
  for (let j = 0; j < cols; j++) {
    unchecked((result[j] = 0.0));
  }

  for (let i = 0; i < rows; i++) {
    const xi = unchecked(x[i]);
    const offset = i * cols;
    for (let j = 0; j < cols; j++) {
      unchecked((result[j] += xi * unchecked(a[offset + j])));
    }
  }
}

/**
 * Outer product: C = x * y^T
 * x is (m), y is (n), C is (m x n)
 */
export function matrix_outer(x: Float64Array, y: Float64Array, result: Float64Array): void {
  const m = x.length;
  const n = y.length;
  checkLen(result.length, checkedMul(m, n));
  for (let i = 0; i < m; i++) {
    const xi = unchecked(x[i]);
    const offset = i * n;
    for (let j = 0; j < n; j++) {
      unchecked((result[offset + j] = xi * unchecked(y[j])));
    }
  }
}

// =============================================================================
// Matrix Transpose
// =============================================================================

/**
 * Transpose matrix: B = A^T
 * A is (rows x cols), B is (cols x rows)
 */
export function matrix_transpose(
  a: Float64Array,
  rows: i32,
  cols: i32,
  result: Float64Array
): void {
  const len = checkedMul(rows, cols);
  checkLen(a.length, len);
  checkLen(result.length, len);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      unchecked((result[j * rows + i] = unchecked(a[i * cols + j])));
    }
  }
}

// =============================================================================
// Matrix Reductions
// =============================================================================

/**
 * Sum of all elements
 */
export function matrix_sum(data: Float64Array): f64 {
  let sum: f64 = 0.0;
  const len = data.length;
  for (let i = 0; i < len; i++) {
    sum += unchecked(data[i]);
  }
  return sum;
}

/**
 * Mean of all elements
 */
export function matrix_mean(data: Float64Array): f64 {
  const len = data.length;
  if (len == 0) return f64.NaN;
  return matrix_sum(data) / f64(len);
}

/**
 * Minimum element
 */
export function matrix_min(data: Float64Array): f64 {
  return f64Min(data);
}

/**
 * Maximum element
 */
export function matrix_max(data: Float64Array): f64 {
  return f64Max(data);
}

/**
 * Frobenius norm (sqrt of sum of squares)
 */
export function matrix_norm_frobenius(data: Float64Array): f64 {
  let sumSq: f64 = 0.0;
  const len = data.length;
  for (let i = 0; i < len; i++) {
    const val = unchecked(data[i]);
    sumSq += val * val;
  }
  return sqrt(sumSq);
}

/**
 * Trace (sum of diagonal elements)
 */
export function matrix_trace(data: Float64Array, rows: i32, cols: i32): f64 {
  checkLen(data.length, checkedMul(rows, cols));
  const n = min(rows, cols);
  let sum: f64 = 0.0;
  for (let i = 0; i < n; i++) {
    sum += unchecked(data[i * cols + i]);
  }
  return sum;
}

/**
 * Sum along rows (result is column vector)
 */
export function matrix_sum_rows(
  data: Float64Array,
  rows: i32,
  cols: i32,
  result: Float64Array
): void {
  checkLen(data.length, checkedMul(rows, cols));
  checkLen(result.length, rows);
  for (let i = 0; i < rows; i++) {
    let sum: f64 = 0.0;
    const offset = i * cols;
    for (let j = 0; j < cols; j++) {
      sum += unchecked(data[offset + j]);
    }
    unchecked((result[i] = sum));
  }
}

/**
 * Sum along columns (result is row vector)
 */
export function matrix_sum_cols(
  data: Float64Array,
  rows: i32,
  cols: i32,
  result: Float64Array
): void {
  checkLen(data.length, checkedMul(rows, cols));
  checkLen(result.length, cols);
  // Clear result
  for (let j = 0; j < cols; j++) {
    unchecked((result[j] = 0.0));
  }

  for (let i = 0; i < rows; i++) {
    const offset = i * cols;
    for (let j = 0; j < cols; j++) {
      unchecked((result[j] += unchecked(data[offset + j])));
    }
  }
}

// =============================================================================
// Matrix Queries
// =============================================================================

/**
 * Check if matrix is square
 */
export function matrix_is_square(rows: i32, cols: i32): bool {
  return rows == cols;
}

/**
 * Check if matrix is symmetric (within tolerance)
 */
export function matrix_is_symmetric(
  data: Float64Array,
  rows: i32,
  cols: i32,
  tolerance: f64
): bool {
  if (rows != cols) return false;
  checkLen(data.length, checkedMul(rows, cols));

  for (let i = 0; i < rows; i++) {
    for (let j = i + 1; j < cols; j++) {
      const aij = unchecked(data[i * cols + j]);
      const aji = unchecked(data[j * cols + i]);
      if (abs(aij - aji) > tolerance) return false;
    }
  }
  return true;
}

/**
 * Check if matrix is diagonal (within tolerance)
 */
export function matrix_is_diagonal(data: Float64Array, rows: i32, cols: i32, tolerance: f64): bool {
  checkLen(data.length, checkedMul(rows, cols));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      if (i != j) {
        if (abs(unchecked(data[i * cols + j])) > tolerance) return false;
      }
    }
  }
  return true;
}

/**
 * Check if matrix equals identity (within tolerance)
 */
export function matrix_is_identity(data: Float64Array, rows: i32, cols: i32, tolerance: f64): bool {
  if (rows != cols) return false;
  checkLen(data.length, checkedMul(rows, cols));

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const expected: f64 = i == j ? 1.0 : 0.0;
      if (abs(unchecked(data[i * cols + j]) - expected) > tolerance) return false;
    }
  }
  return true;
}

// =============================================================================
// In-place Operations
// =============================================================================

/**
 * Scale matrix in place: A *= scalar
 */
export function matrix_scale_inplace(data: Float64Array, scalar: f64): void {
  const len = data.length;
  for (let i = 0; i < len; i++) {
    unchecked((data[i] = unchecked(data[i]) * scalar));
  }
}

/**
 * Add scalar in place: A += scalar
 */
export function matrix_add_scalar_inplace(data: Float64Array, scalar: f64): void {
  const len = data.length;
  for (let i = 0; i < len; i++) {
    unchecked((data[i] = unchecked(data[i]) + scalar));
  }
}

/**
 * Add matrix in place: A += B
 */
export function matrix_add_inplace(a: Float64Array, b: Float64Array): void {
  const len = min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    unchecked((a[i] = unchecked(a[i]) + unchecked(b[i])));
  }
}

/**
 * Copy matrix: dst = src
 */
export function matrix_copy(src: Float64Array, dst: Float64Array): void {
  const len = min(src.length, dst.length);
  for (let i = 0; i < len; i++) {
    unchecked((dst[i] = unchecked(src[i])));
  }
}

// =============================================================================
// Linear Algebra Basics
// =============================================================================

/**
 * AXPY operation: Y = alpha*X + Y (BLAS Level 1)
 */
export function matrix_axpy(alpha: f64, x: Float64Array, y: Float64Array): void {
  const len = min(x.length, y.length);
  for (let i = 0; i < len; i++) {
    unchecked((y[i] = alpha * unchecked(x[i]) + unchecked(y[i])));
  }
}

/**
 * GEMM: C = alpha*A*B + beta*C (General Matrix Multiply)
 * A is (m x k), B is (k x n), C is (m x n)
 */
export function matrix_gemm(
  alpha: f64,
  a: Float64Array,
  m: i32,
  k: i32,
  b: Float64Array,
  n: i32,
  beta: f64,
  c: Float64Array
): void {
  checkLen(a.length, checkedMul(m, k));
  checkLen(b.length, checkedMul(k, n));
  const cLen = checkedMul(m, n);
  checkLen(c.length, cLen);
  // Scale C by beta
  for (let i = 0; i < cLen; i++) {
    unchecked((c[i] = beta * unchecked(c[i])));
  }

  // Add alpha * A * B
  for (let i = 0; i < m; i++) {
    for (let p = 0; p < k; p++) {
      const aip = alpha * unchecked(a[i * k + p]);
      for (let j = 0; j < n; j++) {
        unchecked((c[i * n + j] += aip * unchecked(b[p * n + j])));
      }
    }
  }
}

/**
 * GEMV: y = alpha*A*x + beta*y (General Matrix-Vector Multiply)
 * A is (m x n), x is (n), y is (m)
 */
export function matrix_gemv(
  alpha: f64,
  a: Float64Array,
  m: i32,
  n: i32,
  x: Float64Array,
  beta: f64,
  y: Float64Array
): void {
  checkLen(a.length, checkedMul(m, n));
  checkLen(x.length, n);
  checkLen(y.length, m);
  for (let i = 0; i < m; i++) {
    let dot: f64 = 0.0;
    const offset = i * n;
    for (let j = 0; j < n; j++) {
      dot += unchecked(a[offset + j]) * unchecked(x[j]);
    }
    unchecked((y[i] = alpha * dot + beta * unchecked(y[i])));
  }
}
