# evaluateTensorExpr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
evaluateTensorExpr(expr: TensorExpr, bindings: Readonly<Record<string, Tensor>>): Tensor
```

**See Also:** [`arrayDepth`](arrayDepth.md) · [`arrayReduce`](arrayReduce.md) · [`hodgeDual`](hodgeDual.md) · [`inner`](inner.md) · [`leviCivitaTensor`](leviCivitaTensor.md) · [`tensorAdd`](../t-z/tensorAdd.md) · [`tensorContract`](../t-z/tensorContract.md) · [`tensorDimensions`](../t-z/tensorDimensions.md)
<!-- END GENERATED -->

Evaluate a symbolic tensor expression with concrete tensor bindings.

## Details

- `tensor.evaluateTensorExpr(expr, bindings)` substitutes a concrete `Tensor` for every symbolic atom of the expression tree built by `tensorSymbol`, `tensorAdd`, `tensorScale`, `tensorProduct`, `tensorTranspose` and `tensorContract`, and returns the final `Tensor`.
- The `kind: 'zero'` atom yields `Tensor.zeros(dims)` without a binding.
- A symbol without a binding throws, and a bound `Tensor` whose shape differs from the symbol's declared `dims` throws `RangeError`.

## Examples

### Basic Examples

```ts
const a = tensor.tensorSymbol('A', [2, 2]);
const at = tensor.tensorTranspose(a);
const bindings = {
  A: tensor.Tensor.fromArray([
    [1, 2],
    [3, 4],
  ]),
};
Array.from(tensor.evaluateTensorExpr(at, bindings).data); // => [1, 3, 2, 4]
const scaled = tensor.tensorScale(2, a);
Array.from(tensor.evaluateTensorExpr(scaled, bindings).data); // => [2, 4, 6, 8]
```

## See Also

[`tensorSymbol`](../t-z/tensorSymbol.md) builds the symbols, [`tensorExpand`](../t-z/tensorExpand.md) and [`tensorReduce`](../t-z/tensorReduce.md) simplify symbolically, and [`tensorTranspose`](../t-z/tensorTranspose.md) documents the permutation convention.
