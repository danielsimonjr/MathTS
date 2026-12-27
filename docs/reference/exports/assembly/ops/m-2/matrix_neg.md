# matrix_neg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_neg(a: Float64Array, result: Float64Array): void
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Negates a matrix, element-wise.

## Details

- `matrix_neg(a, result)` negates each flat slot; the kernel writes `min(a.length, result.length)` slots.
- Negation flips the sign of zero. The kernel processes the shorter of the input and output lengths.

## Examples

### Basic Examples

```ts
const r = new Float64Array(6);
matrix_neg(new Float64Array([1, 2, 3, 4, 5, 6]), r);
Array.from(r); // => [-1, -2, -3, -4, -5, -6]
```

### Possible Issues

Use `Object.is` to distinguish the two zeros after negation.

```ts
const out = new Float64Array(2);
matrix_neg(Float64Array.of(0, -0), out);
Object.is(out[0], -0); // => true
Object.is(out[1], 0); // => true
```

## See Also

[matrix_scale](matrix_scale.md) with `-1` gives the same slots, and [matrix_sub](matrix_sub.md) subtracts two buffers.
