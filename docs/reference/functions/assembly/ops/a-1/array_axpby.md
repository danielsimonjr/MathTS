# array_axpby

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_axpby(alpha: f64, a: Float64Array, beta: f64, b: Float64Array, result: Float64Array): void
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_clamp_inplace`](array_clamp_inplace.md)
<!-- END GENERATED -->

Scales two arrays and adds the scaled terms, written to `result`.

## Details

- `array_axpby(alpha, a, beta, b, result)` stores `alpha*a[i] + beta*b[i]` in `result[i]`; the two inputs keep their values.
- `result` needs `a.length` elements, and `b` needs the same length as `a`; a shorter `result` traps.
- `beta` = 0 reduces the kernel to a scaled copy of `a`; `alpha` = 0 reduces it to a scaled copy of `b`.
- The name follows the BLAS `axpby` primitive: a times x plus b times y.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_axpby(2, new Float64Array([1, 2]), 3, new Float64Array([10, 20]), r);
Array.from(r); // => [32, 64]
```

## See Also

[array_scale](../a-2/array_scale.md) scales one array, and [matrix_axpy](../m-1/matrix_axpy.md) scales a matrix-column vector in place.
