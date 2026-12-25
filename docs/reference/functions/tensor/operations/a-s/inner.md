# inner

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
inner(a: Tensor, b: Tensor): Tensor
inner(a: Tensor, b: Tensor, f: (x: TensorScalarValue, y: TensorScalarValue) => TensorScalarInput, g: (values: ReadonlyArray<TensorScalarValue>) => TensorScalarInput): Tensor
```

**See Also:** [`arrayDepth`](arrayDepth.md) · [`arrayReduce`](arrayReduce.md) · [`evaluateTensorExpr`](evaluateTensorExpr.md) · [`hodgeDual`](hodgeDual.md) · [`leviCivitaTensor`](leviCivitaTensor.md) · [`tensorAdd`](../t-z/tensorAdd.md) · [`tensorContract`](../t-z/tensorContract.md) · [`tensorDimensions`](../t-z/tensorDimensions.md)
<!-- END GENERATED -->

Contract the last axis of one tensor with the first axis of another.

## Details

- `tensor.inner(a, b)` forms `out[i..., j...] = Σm a[i..., m] · b[m, j...]`, the Wolfram `Inner[Times, a, b, Plus]` shape: the last axis of `a` contracts with the first axis of `b`.
- The dimensions must agree (`a.shape[last] === b.shape[0]`), and both need rank 1 or more.
- `tensor.inner(a, b, f, g)` with two functions replaces the product with `f(x, y)` and the summation with `g(values)`, where `g` receives the list of `f`-paired values per output cell.
- The output dtype is the promotion of the two input dtypes.

## Examples

### Basic Examples

```ts
const a = tensor.Tensor.fromArray([
  [1, 2],
  [3, 4],
]);
const b = tensor.Tensor.fromArray([
  [5, 6],
  [7, 8],
]);
Array.from(tensor.inner(a, b).data); // => [19, 22, 43, 50]
Array.from(tensor.inner(a, b).shape); // => [2, 2]
const v = tensor.Tensor.fromArray([1, 2, 3]);
const w = tensor.Tensor.fromArray([4, 5, 6]);
Array.from(tensor.inner(v, w).data); // => [32]
const alt = tensor.inner(
  v,
  w,
  (x, y) => x * y,
  (vals) => Math.max(...vals)
);
Array.from(alt.data); // => [18]
```

## See Also

[`tensorProduct`](../t-z/tensorProduct.md) builds the symbolic outer product, and [`einsum`](einsum.md) contracts mixed axis pairs in one subscript string.
