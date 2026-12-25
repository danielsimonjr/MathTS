# arrayReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
arrayReduce(fn: ArrayReducer, input: Tensor | NestedTensorValue, axes: number | ReadonlyArray<number>, opts?: ArrayReduceOptions): Tensor
```

**See Also:** [`arrayDepth`](arrayDepth.md) · [`evaluateTensorExpr`](evaluateTensorExpr.md) · [`hodgeDual`](hodgeDual.md) · [`inner`](inner.md) · [`leviCivitaTensor`](leviCivitaTensor.md) · [`tensorAdd`](../t-z/tensorAdd.md) · [`tensorContract`](../t-z/tensorContract.md) · [`tensorDimensions`](../t-z/tensorDimensions.md)
<!-- END GENERATED -->

Reduce a tensor along axes with a reducer name or function.

## Details

- `tensor.arrayReduce(fn, input, axes, opts?)` reduces a `Tensor` or nested array along `axes` (Wolfram `ArrayReduce[f, array, axes]`).
- The reducer `fn` is a built-in name — `'sum'`, `'mean'`, `'prod'`, `'max'`, `'min'`, `'all'`, `'any'`, `'var'`, `'std'` — or a function that receives each axis slice as its own `Tensor` and returns a scalar or a `Tensor` of equal shape for every slice.
- `opts.keepDims = true` keeps the reduced axes as length-1 dimensions; without it they drop.
- A custom reducer returning a `Tensor` appends that slice shape after the surviving axes, so a reducer like `(s) => s.transpose([1, 0])` changes the output shape.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [1, 2],
  [3, 4],
]);
Array.from(tensor.arrayReduce('sum', t, 0).data); // => [4, 6]
const shapes = tensor.arrayReduce((s) => s.sum([0]), t, 1);
shapes.shape; // => [2]
Array.from(shapes.data); // => [3, 7]
Array.from(tensor.arrayReduce('max', t, [0], { keepDims: true }).data); // => [3, 4]
```

## See Also

[`evaluateTensorExpr`](evaluateTensorExpr.md) evaluates symbolic forms, and the `Tensor` reduction methods behind the built-in names run the same kernels.
