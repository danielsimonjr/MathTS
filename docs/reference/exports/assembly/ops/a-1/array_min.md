# array_min

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_min(data: Float64Array): f64
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Smallest element of an array.

## Details

- `array_min(data)` scans the array in index order and returns the smallest element.
- An empty array gives `NaN`.

## Examples

### Basic Examples

```ts
array_min(new Float64Array([3, 9, 1])); // => 1
```

## See Also

[array_max](array_max.md) mirrors it, and [array_argmin](array_argmin.md) gives the index instead of the value.
