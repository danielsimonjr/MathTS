# registerPageTensorBoxer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/tensor-bridge.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/tensor-bridge.ts)

**Surfaces:** package root

**Usage**

```ts
registerPageTensorBoxer(boxer: PageTensorBoxer): void
```

**See Also:** [`isTensorBoxLike`](../i-j/isTensorBoxLike.md)
<!-- END GENERATED -->

Register the constructor that wraps batched-operation outputs back as `Tensor`.

## Details

- The tensor package calls this when it loads, so the page-wise (`page*`) and batched (`*Batched`) operations return tensors for tensor inputs without a package dependency from `matrix` on `tensor`.
- The boxer takes `createReal(shape, data)` and optionally `createComplex(shape, re, im)`; after registration, [`isTensorBoxLike`](../i-j/isTensorBoxLike.md) still guards inputs by shape, not by registration.
- A boxed input keeps its kind; an array or `DenseMatrix` input keeps returning its own container type.

## Examples

### Basic Examples

```ts
registerPageTensorBoxer({ createReal: (shape, data) => ({ shape, data }) }); // => undefined
isTensorBoxLike({ shape: [2, 2], data: Float64Array.of(1, 2, 3, 4) }); // => true
```

## See Also

[`isTensorBoxLike`](../i-j/isTensorBoxLike.md), [`isNativeMatrix`](../../types/a-t/isNativeMatrix.md).
