# arrayDepth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
arrayDepth(input: unknown): number
```

**See Also:** [`arrayReduce`](arrayReduce.md) · [`evaluateTensorExpr`](evaluateTensorExpr.md) · [`hodgeDual`](hodgeDual.md) · [`inner`](inner.md) · [`leviCivitaTensor`](leviCivitaTensor.md) · [`tensorAdd`](../t-z/tensorAdd.md) · [`tensorContract`](../t-z/tensorContract.md) · [`tensorDimensions`](../t-z/tensorDimensions.md)
<!-- END GENERATED -->

Return the depth to which a value is a full rectangular array.

## Details

- `tensor.arrayDepth(input)` reports the uniform nesting depth: `shape.length` for a `Tensor`, `2` for a `DenseMatrix`, `1` for a `TypedArray`, `0` for a scalar, and the Wolfram `ArrayDepth` recursion for nested arrays.
- Unlike `tensorDimensions`, a jagged array does not throw: `[ [1, 2], [3] ]` reports the depth at which all elements stop being arrays, here `1`.
- A `null` or `undefined` input throws `TypeError`.

## Examples

### Basic Examples

```ts
tensor.arrayDepth([
  [1, 2],
  [3, 4],
]); // => 2
tensor.arrayDepth([1, 2, 3]); // => 1
tensor.arrayDepth(2.5); // => 0
const tt = tensor.Tensor.fromArray([
  [1, 2],
  [3, 4],
  [5, 6],
]);
tensor.arrayDepth(tt); // => 2
const jagged = [[1, 2], [3]];
tensor.arrayDepth(jagged); // => 1
```

## See Also

[`tensorDimensions`](../t-z/tensorDimensions.md) throws on the same jagged input, and [`ndim`](<../../(root)/i-u/ndim.md>) is the NumPy name on a rectangular array.
