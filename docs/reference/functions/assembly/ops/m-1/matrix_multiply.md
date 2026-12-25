# matrix_multiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_multiply(a: Float64Array, aRows: i32, aCols: i32, b: Float64Array, bCols: i32, result: Float64Array): void
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Matrix product of two row-major buffers.

## Details

- `matrix_multiply(a, aRows, aCols, b, bCols, result)` computes the naive `i-k-j` product into `result`, which needs `aRows * bCols` elements; `a` needs `aRows * aCols` and `b` needs `aCols * bCols`.
- The kernel zeroes `result` first, so a reused buffer needs no clearing, and every dimension mismatch traps with the bounds check instead of reading garbage.

## Examples

### Basic Examples

```ts
const r = new Float64Array(6);
matrix_multiply(
  new Float64Array([1, 2, 3, 4, 5, 6]),
  2,
  3,
  new Float64Array([9, 8, 7, 6, 5, 4, 3, 2, 1]),
  3,
  r
);
Array.from(r); // => [30, 24, 18, 84, 69, 54]
```

## See Also

[matrix_gemm](matrix_gemm.md) adds the alpha and beta scales of BLAS, and [matrix_multiply_simd_ptr](../m-2/matrix_multiply_simd_ptr.md) is the SIMD pointer form.
