# tensorAdd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
tensorAdd(...terms: ReadonlyArray<TensorExpr>): TensorAddExpr
```

**See Also:** [`arrayDepth`](../a-s/arrayDepth.md) · [`arrayReduce`](../a-s/arrayReduce.md) · [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) · [`hodgeDual`](../a-s/hodgeDual.md) · [`inner`](../a-s/inner.md) · [`leviCivitaTensor`](../a-s/leviCivitaTensor.md) · [`tensorContract`](tensorContract.md) · [`tensorDimensions`](tensorDimensions.md)
<!-- END GENERATED -->

Build the symbolic sum of tensor expressions.

## Details

- `tensor.tensorAdd(...terms)` returns a symbolic `{ kind: 'add', terms }` expression (Wolfram `TensorAdd`); pass the result to `evaluateTensorExpr` to compute a `Tensor`.
- Every term must be a `TensorExpr` of identical dimensions; mismatched dimensions throw `RangeError`. At least one term is required.
- `tensorExpand` distributes over the sum and `tensorReduce` combines like terms; the sum stays symbolic until evaluation.

## Examples

### Basic Examples

```ts
const a = tensor.tensorSymbol('A', [2, 2]);
const b = tensor.tensorSymbol('B', [2, 2]);
const s = tensor.tensorAdd(a, b);
s.kind; // => "add"
s.terms.length; // => 2
tensor.tensorDimensions(s); // => [2, 2]
```

## See Also

[`tensorScale`](tensorScale.md) multiplies a term by a scalar, [`tensorExpand`](tensorExpand.md) flattens products over the sum, and [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) evaluates it.
