# array_argmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_argmax(data: Float64Array): i32
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md) · [`array_clamp_inplace`](array_clamp_inplace.md)
<!-- END GENERATED -->

Index of the largest element.

## Details

- `array_argmax(data)` returns the index of the first element that holds the maximum.
- An empty array gives `-1`.

## Examples

### Basic Examples

```ts
array_argmax(new Float64Array([3, 9, 1])); // => 1
```

### Possible Issues

Indices start at zero. A tie keeps the earlier index, and an empty buffer has no valid index.

```ts
array_argmax(Float64Array.of(4, 9, 6, 9)); // => 1
array_argmax(new Float64Array(0)); // => -1
```

## See Also

[array_max](array_max.md) gives the maximum itself, and [array_argmin](array_argmin.md) mirrors it for the minimum.
