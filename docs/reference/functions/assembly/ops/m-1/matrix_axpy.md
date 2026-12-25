# matrix_axpy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_axpy(alpha: f64, x: Float64Array, y: Float64Array): void
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md) · [`matrix_fill`](matrix_fill.md)
<!-- END GENERATED -->

Scaled vector add: `y = alpha*x + y`.

## Details

- `matrix_axpy(alpha, x, y)` adds `alpha * x[i]` to every slot of `y`; the kernel truncates to the shorter buffer.
- The name follows the BLAS `axpy` primitive, and it operates on one dimension, whichever the caller passes.

## Examples

### Basic Examples

```ts
const y = new Float64Array([10, 20]);
matrix_axpy(3, new Float64Array([1, 2]), y);
Array.from(y); // => [13, 26]
```

## See Also

[matrix_gemv](matrix_gemv.md) contracts a row instead, and [array_axpby](../a-1/array_axpby.md) keeps the result separate.
