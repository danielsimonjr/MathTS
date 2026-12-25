# array_distance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_distance(a: Float64Array, b: Float64Array): f64
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Euclidean distance between two vectors.

## Details

- `array_distance(a, b)` computes the Euclidean norm of `a - b` over the element-wise differences.
- Both arrays need the same length; the kernel reads the full length of `a`.
- The computation stays one norm call, so a distance matrix needs one call per pair.

## Examples

### Basic Examples

```ts
array_distance(new Float64Array([0, 0]), new Float64Array([3, 4])); // => 5
```

## See Also

[array_dot](array_dot.md) gives the product form, and [pairwise_sq_dist_ptr](../n-v/pairwise_sq_dist_ptr.md) computes every pair at once over pointer buffers.
