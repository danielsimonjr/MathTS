# matrix_min

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_min(data: Float64Array): f64
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Smallest element.

## Details

- `matrix_min(data)` scans the flat slots and returns the smallest value; an empty buffer gives `NaN`.
- The flat order makes the scan shape-independent.

## Examples

### Basic Examples

```ts
matrix_min(new Float64Array([1, 2, 3, 4, 5, 6])); // => 1
```

## See Also

[matrix_max](matrix_max.md) mirrors it, and [array_min](../a-1/array_min.md) is the real-array kernel.
