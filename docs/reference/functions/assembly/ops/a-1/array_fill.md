# array_fill

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_fill(a: Float64Array, value: f64): void
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Fills an array with one value.

## Details

- `array_fill(a, value)` stores `value` in every element of `a`.
- The kernel writes the full length of `a` and reads nothing, so calling it on a fresh result buffer prepares any element-wise kernel.

## Examples

### Basic Examples

```ts
const a = new Float64Array(3);
array_fill(a, 7);
Array.from(a); // => [7, 7, 7]
```

## See Also

[array_copy](array_copy.md) copies element values, and [matrix_fill](../m-1/matrix_fill.md) fills a row-major matrix buffer.
