# matrix_gemm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_gemm(alpha: f64, a: Float64Array, m: i32, k: i32, b: Float64Array, n: i32, beta: f64, c: Float64Array): void
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

General matrix multiply: `C = alpha*A*B + beta*C`.

## Details

- `matrix_gemm(alpha, a, m, k, b, n, beta, c)` scales the `m × n` buffer `c` by `beta` and adds `alpha` times the `m × k` by `k × n` product, in the `i-p-j` loop order.
- The kernel reads `c` as an accumulator, so a `beta` of `0` with a zero `c` reduces to the plain product, and a `beta` of `1` accumulates into the call site's buffer.

## Examples

### Basic Examples

```ts
const c = new Float64Array(4);
matrix_gemm(2, new Float64Array([1, 2, 3, 4]), 2, 2, new Float64Array([5, 6, 7, 8]), 2, 0, c);
Array.from(c); // => [38, 44, 86, 100]
```

```ts
const c = new Float64Array([2, 2, 2, 2]);
matrix_gemm(1, new Float64Array([1, 2, 3, 4]), 2, 2, new Float64Array([5, 6, 7, 8]), 2, 1, c);
Array.from(c); // => [21, 24, 45, 52]
```

## See Also

[matrix_multiply](matrix_multiply.md) is the unscaled product, and [matrix_gemv](matrix_gemv.md) is the matrix-vector form.
