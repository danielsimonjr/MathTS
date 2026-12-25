# array_dot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_dot(a: Float64Array, b: Float64Array): f64
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Dot product of two vectors.

## Details

- `array_dot(a, b)` sums the products `a[i] * b[i]`, and both arrays need the same length.
- The sum is pairwise compensated... the kernel reduces in one loop, in index order, so a cancellation-heavy sum keeps less accuracy than a compensated reduction.

## Examples

### Basic Examples

```ts
array_dot(new Float64Array([1, 2]), new Float64Array([3, 4])); // => 11
```

## See Also

[array_cosine_similarity](array_cosine_similarity.md) normalizes it, and [array_sum](../a-2/array_sum.md) sums one array.
