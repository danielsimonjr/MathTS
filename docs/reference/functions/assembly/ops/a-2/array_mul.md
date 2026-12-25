# array_mul

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_mul(a: Float64Array, b: Float64Array, result: Float64Array): void
```

**See Also:** [`array_abs`](../a-1/array_abs.md) · [`array_add`](../a-1/array_add.md) · [`array_add_inplace`](../a-1/array_add_inplace.md) · [`array_add_scalar`](../a-1/array_add_scalar.md) · [`array_add_scalar_inplace`](../a-1/array_add_scalar_inplace.md) · [`array_argmax`](../a-1/array_argmax.md) · [`array_argmin`](../a-1/array_argmin.md) · [`array_axpby`](../a-1/array_axpby.md)
<!-- END GENERATED -->

Multiplies two arrays element-wise, written to `result`.

## Details

- `array_mul(a, b, result)` stores `a[i] * b[i]` in `result[i]`; the two inputs keep their values.
- All three arrays need the same length; the kernel reads and writes the full length of `a`.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_mul(new Float64Array([2, 3]), new Float64Array([4, 5]), r);
Array.from(r); // => [8, 15]
```

## See Also

[array_div](../a-1/array_div.md) divides element-wise, and [mul_f64](../m-2/mul_f64.md) multiplies two scalars.
