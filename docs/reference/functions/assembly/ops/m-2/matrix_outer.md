# matrix_outer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_outer(x: Float64Array, y: Float64Array, result: Float64Array): void
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Outer product of two vectors.

## Details

- `matrix_outer(x, y, result)` stores `x[i] * y[j]` at the flat slot `i * y.length + j`, so `result` needs `x.length * y.length` elements.
- The kernel reads the shape from the vector lengths, and `y.length = 1` reduces it to a scaled copy of `x`.

## Examples

### Basic Examples

```ts
const r = new Float64Array(6);
matrix_outer(new Float64Array([1, 2]), new Float64Array([3, 4, 5]), r);
Array.from(r); // => [3, 4, 5, 6, 8, 10]
```

## See Also

[matrix_vector_multiply](matrix_vector_multiply.md) contracts instead, and [matrix_axpy](../m-1/matrix_axpy.md) is the rank-1 update of BLAS.
