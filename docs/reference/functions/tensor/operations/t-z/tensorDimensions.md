# tensorDimensions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
tensorDimensions(input: unknown): number[]
```

**See Also:** [`arrayDepth`](../a-s/arrayDepth.md) · [`arrayReduce`](../a-s/arrayReduce.md) · [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) · [`hodgeDual`](../a-s/hodgeDual.md) · [`inner`](../a-s/inner.md) · [`leviCivitaTensor`](../a-s/leviCivitaTensor.md) · [`tensorAdd`](tensorAdd.md) · [`tensorContract`](tensorContract.md)
<!-- END GENERATED -->

Return the dimensions list of a tensor or tensor expression.

## Details

- `tensor.tensorDimensions(input)` returns the per-axis lengths of a `Tensor` (its shape copy), a `DenseMatrix` (`[rows, cols]`), a `TypedArray` (`[length]`), a rectangular nested array, or the symbolic result of the `TensorExpr` builders; a scalar gives `[]` (Wolfram `TensorDimensions`).
- For an expression the dimensions compose: a product concatenates factor dimensions, a transpose reorders by the pull permutation, a contract drops the contracted pairs, and an add returns the shared dimensions.
- Jagged nested arrays throw `TypeError`; scalar, `bigint`, and boolean inputs return `[]`.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [1, 2],
  [3, 4],
  [5, 6],
]);
tensor.tensorDimensions(t); // => [3, 2]
tensor.tensorDimensions([
  [1, 2],
  [3, 4],
]); // => [2, 2]
tensor.tensorDimensions(2.5); // => []
const a = tensor.tensorSymbol('A', [2, 3]);
const b = tensor.tensorSymbol('B', [3, 4]);
tensor.tensorDimensions(tensor.tensorProduct(a, b)); // => [2, 3, 3, 4]
```

## See Also

[`tensorRank`](tensorRank.md) returns only the number of axes, and [`arrayDepth`](../a-s/arrayDepth.md) is the jagged-safe depth cousin.
