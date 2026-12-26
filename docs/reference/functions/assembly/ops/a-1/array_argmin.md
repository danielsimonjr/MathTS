# array_argmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_argmin(data: Float64Array): i32
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_axpby`](array_axpby.md) · [`array_clamp_inplace`](array_clamp_inplace.md)
<!-- END GENERATED -->

Index of the smallest element.

## Details

- `array_argmin(data)` returns the index of the first element that holds the minimum.
- An empty array gives `-1`.

## Examples

### Basic Examples

```ts
array_argmin(new Float64Array([3, 9, 1])); // => 2
```

### Possible Issues

Indices start at zero. A tie keeps the earlier index, and an empty buffer has no valid index.

```ts
array_argmin(Float64Array.of(4, 1, 6, 1)); // => 1
array_argmin(new Float64Array(0)); // => -1
```

## See Also

[array_min](array_min.md) gives the minimum itself, and [array_argmax](array_argmax.md) mirrors it for the maximum.
