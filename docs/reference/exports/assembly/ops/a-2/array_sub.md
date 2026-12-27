# array_sub

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_sub(a: Float64Array, b: Float64Array, result: Float64Array): void
```

**See Also:** [`array_abs`](../a-1/array_abs.md) · [`array_add`](../a-1/array_add.md) · [`array_add_inplace`](../a-1/array_add_inplace.md) · [`array_add_scalar`](../a-1/array_add_scalar.md) · [`array_add_scalar_inplace`](../a-1/array_add_scalar_inplace.md) · [`array_argmax`](../a-1/array_argmax.md) · [`array_argmin`](../a-1/array_argmin.md) · [`array_axpby`](../a-1/array_axpby.md)
<!-- END GENERATED -->

Subtracts two arrays element-wise, written to `result`.

## Details

- `array_sub(a, b, result)` stores `a[i] - b[i]` in `result[i]`; the two inputs keep their values.
- All three arrays need the same length; the kernel reads and writes the full length of `a`.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_sub(new Float64Array([10, 20]), new Float64Array([1, 5]), r);
Array.from(r); // => [9, 15]
```

## See Also

[array_add](../a-1/array_add.md) is the inverse step, and [sub_f64](../n-v/sub_f64.md) subtracts two scalars.
