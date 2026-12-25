# matrix_copy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_copy(src: Float64Array, dst: Float64Array): void
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md) · [`matrix_fill`](matrix_fill.md)
<!-- END GENERATED -->

Copies one matrix buffer into another.

## Details

- `matrix_copy(src, dst)` copies flat slots to the shorter length; a longer `dst` keeps its tail.
- The copy runs one linear pass and allocates nothing on the stub heap.

## Examples

### Basic Examples

```ts
const dst = new Float64Array(3);
matrix_copy(new Float64Array([1, 2, 3]), dst);
Array.from(dst); // => [1, 2, 3]
```

## See Also

[matrix_zeros](../m-2/matrix_zeros.md) prepares a fresh buffer, and [array_copy](../a-1/array_copy.md) is the vector form.
