# array_max

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_max(data: Float64Array): f64
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Largest element of an array.

## Details

- `array_max(data)` scans the array in index order and returns the largest element.
- An empty array gives `NaN`; a `NaN` element wins the scan, because every comparison against `NaN` is false and the scan keeps the first value.

## Examples

### Basic Examples

```ts
array_max(new Float64Array([3, 9, 1])); // => 9
```

## See Also

[array_min](array_min.md) mirrors it, and [array_argmax](array_argmax.md) gives the index instead of the value.
