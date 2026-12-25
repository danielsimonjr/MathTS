# tensorRank

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
tensorRank(input: unknown): number
```

**See Also:** [`arrayDepth`](../a-s/arrayDepth.md) · [`arrayReduce`](../a-s/arrayReduce.md) · [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) · [`hodgeDual`](../a-s/hodgeDual.md) · [`inner`](../a-s/inner.md) · [`leviCivitaTensor`](../a-s/leviCivitaTensor.md) · [`tensorAdd`](tensorAdd.md) · [`tensorContract`](tensorContract.md)
<!-- END GENERATED -->

Return the number of axes of a tensor or tensor expression.

## Details

- `tensor.tensorRank(input)` is `tensorDimensions(input).length`: the axis count of a `Tensor`, `DenseMatrix`, `TypedArray`, rectangular nested array, or `TensorExpr`, and `0` for any scalar (Wolfram `TensorRank`).
- A jagged array throws through the same `TypeError` as `tensorDimensions`.

## Examples

### Basic Examples

```ts
tensor.tensorRank([
  [1, 2],
  [3, 4],
]); // => 2
tensor.tensorRank([1, 2, 3]); // => 1
tensor.tensorRank(5); // => 0
tensor.tensorRank(tensor.tensorSymbol('A', [3, 3, 3])); // => 3
```

## See Also

[`tensorDimensions`](tensorDimensions.md) returns the full dimensions list and [`arrayDepth`](../a-s/arrayDepth.md) is the jagged-safe depth query.
