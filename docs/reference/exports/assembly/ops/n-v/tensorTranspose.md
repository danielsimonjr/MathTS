# tensorTranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/tensor.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/tensor.ts)

**Surfaces:** package root

**Usage**

```ts
tensorTranspose(data: Float64Array, shape: Float64Array, perm: Float64Array): Float64Array
```

<!-- END GENERATED -->

Permutes the axes of a row-major dense tensor.

## Details

- `tensorTranspose(data, shape, perm)` returns the permuted flat tensor, with `shape` and `perm` same-length arrays read as integers; the output shape is `shape[perm[k]]` in position `k`.
- The kernel validates every input and returns the EMPTY array for a rank outside `1…16`, a permutation entry outside `0…rank-1`, a repeated axis, non-integer or non-finite entries, a total above `0x0fffffff`, or `data.length` that does not equal the shape product.
- `perm = [2, 1, 0]` is the matrix transpose of the rank-3 shape.

## Examples

### Basic Examples

```ts
const z = wasm.tensorTranspose(
  new Float64Array([1, 2, 3, 4, 5, 6]),
  new Float64Array([2, 3]),
  new Float64Array([1, 0])
);
Array.from(z); // => [1, 4, 2, 5, 3, 6]
```

```ts
const z = wasm.tensorTranspose(
  new Float64Array([1, 2, 3, 4, 5, 6]),
  new Float64Array([2, 3]),
  new Float64Array([0, 2])
);
Array.from(z); // => []
```

## See Also

[matrix_transpose](../m-2/matrix_transpose.md) is the rank-2 form, and the `tensor` package ops hold the managed Tensor type.
