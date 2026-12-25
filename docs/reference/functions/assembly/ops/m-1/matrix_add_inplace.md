# matrix_add_inplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_add_inplace(a: Float64Array, b: Float64Array): void
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md) · [`matrix_fill`](matrix_fill.md)
<!-- END GENERATED -->

Adds one matrix into another, in place.

## Details

- `matrix_add_inplace(a, b)` stores `a[i] + b[i]` in every flat slot of `a`; the kernel truncates to the shorter buffer, so a longer `b` leaves the tail of `a` untouched.

## Examples

### Basic Examples

```ts
const a = new Float64Array([1, 2, 3]);
matrix_add_inplace(a, new Float64Array([10, 20, 30]));
Array.from(a); // => [11, 22, 33]
```

## See Also

[matrix_add](matrix_add.md) writes to a separate result, and [matrix_axpy](matrix_axpy.md) scales the added term.
