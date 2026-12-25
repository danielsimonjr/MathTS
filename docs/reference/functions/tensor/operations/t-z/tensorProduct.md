# tensorProduct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
tensorProduct(...factors: ReadonlyArray<TensorExpr>): TensorProductExpr
```

**See Also:** [`arrayDepth`](../a-s/arrayDepth.md) · [`arrayReduce`](../a-s/arrayReduce.md) · [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) · [`hodgeDual`](../a-s/hodgeDual.md) · [`inner`](../a-s/inner.md) · [`leviCivitaTensor`](../a-s/leviCivitaTensor.md) · [`tensorAdd`](tensorAdd.md) · [`tensorContract`](tensorContract.md)
<!-- END GENERATED -->

Build the symbolic tensor (outer) product of expressions.

## Details

- `tensor.tensorProduct(...factors)` returns a symbolic `{ kind: 'product', factors }` expression (Wolfram `TensorProduct`): the dimensions concatenate in factor order, and the node is evaluated by `evaluateTensorExpr` or simplified by `tensorExpand`.
- At least one factor is required, and every factor must be a `TensorExpr`; the same builders accept concrete `Tensor` values only at evaluation time.

## Examples

### Basic Examples

```ts
const a = tensor.tensorSymbol('A', [2, 3]);
const b = tensor.tensorSymbol('B', [3, 4]);
const p = tensor.tensorProduct(a, b);
p.kind; // => 'product'
tensor.tensorDimensions(p); // => [2, 3, 3, 4]
p.factors.length; // => 2
```

## See Also

[`tensorKron`](tensorKron.md) computes the numeric Kronecker product of two concrete tensors, and [`tensorExpand`](tensorExpand.md) distributes the product over sums.
