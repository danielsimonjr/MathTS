# isTensorBoxLike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/tensor-bridge.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/tensor-bridge.ts)

**Surfaces:** package root

**Usage**

```ts
isTensorBoxLike(x: unknown): x is TensorBoxLike
```

**See Also:** [`registerPageTensorBoxer`](../q-r/registerPageTensorBoxer.md)
<!-- END GENERATED -->

Test for a duck-typed `Tensor` input of the page-wise operations.

## Details

- `isTensorBoxLike(x)` is `true` for the object shape the batched and page-wise functions read: a non-array `shape` array plus a `data` buffer or a `toArray` method.
- The test is structural, so the guard accepts a `Tensor` from `@danielsimonjr/mathts-tensor` without importing it, and it rejects a plain array and a `DenseMatrix`.
- The batched kernels read their inputs through this guard and wrap every `Tensor` output back as `Tensor` through the boxer that [`registerPageTensorBoxer`](../q-r/registerPageTensorBoxer.md) holds.

## Examples

### Basic Examples

```ts
isTensorBoxLike({ shape: [2, 2], data: new Float64Array(4) }); // => true
isTensorBoxLike([[1, 2]]); // => false
```

## See Also

[`registerPageTensorBoxer`](../q-r/registerPageTensorBoxer.md) holds the constructor the boxing path calls.
