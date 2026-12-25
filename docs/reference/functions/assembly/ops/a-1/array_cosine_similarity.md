# array_cosine_similarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_cosine_similarity(a: Float64Array, b: Float64Array): f64
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Cosine of the angle between two vectors.

## Details

- `array_cosine_similarity(a, b)` computes the dot product of `a` and `b` divided by the product of their Euclidean norms.
- Both arrays need the same length. Two zero vectors give `0`... a zero norm would divide by zero and give `NaN`: the kernel does not special-case it.

## Examples

### Basic Examples

```ts
array_cosine_similarity(new Float64Array([1, 1]), new Float64Array([2, 2])); // => 1
```

```ts
array_cosine_similarity(new Float64Array([1, 0]), new Float64Array([0, 2])); // => 0
```

## See Also

[array_dot](array_dot.md) gives the unnormalized product, and [array_norm](../a-2/array_norm.md) gives the Euclidean norm.
