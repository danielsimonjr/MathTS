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

Type guard for the duck-typed `Tensor` shape (`shape` plus `data` or `toArray`).

## Details

- `true` for any non-array object with an array `shape` and a `data` or `toArray` field — the minimal surface a tensor needs so the batched and page-wise operations can share it without a package dependency.
- A `DenseMatrix` and a plain array are `false` on purpose: the batched operations keep their own branches for those.
- When `@danielsimonjr/mathts-tensor` loads, it registers its constructor through [`registerPageTensorBoxer`](../q-r/registerPageTensorBoxer.md), so a `Tensor` input also resolves back to a `Tensor` output.

## Examples

### Basic Examples

```ts
isTensorBoxLike({ shape: [2, 2], data: Float64Array.of(1, 2, 3, 4) }); // => true
isTensorBoxLike(parallelMatrix([[1]])); // => false
isTensorBoxLike([[1]]); // => false
```

## See Also

[`registerPageTensorBoxer`](../q-r/registerPageTensorBoxer.md), [`isPackedMatrixDescriptor`](isPackedMatrixDescriptor.md), [`isNativeMatrix`](../../types/a-t/isNativeMatrix.md).
