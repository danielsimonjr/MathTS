# tensorReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
tensorReduce(expr: Tensor): Tensor
tensorReduce(expr: TensorExpr): TensorExpr
```

**See Also:** [`arrayDepth`](../a-s/arrayDepth.md) · [`arrayReduce`](../a-s/arrayReduce.md) · [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) · [`hodgeDual`](../a-s/hodgeDual.md) · [`inner`](../a-s/inner.md) · [`leviCivitaTensor`](../a-s/leviCivitaTensor.md) · [`tensorAdd`](tensorAdd.md) · [`tensorContract`](tensorContract.md)
<!-- END GENERATED -->

Simplify a symbolic tensor expression with its declared symmetries.

## Details

- `tensor.tensorReduce(expr)` canonicalizes every monomial of the expanded expression, applies the declared symmetries of the `tensorSymbol` atoms, and drops vanishing and duplicated terms, returning the reduced `TensorExpr`.
- The reduction proves sum identities automatically: `A + Aᵀ = 0` for antisymmetric `A`, `Tr(A) = 0` and `Tr(Aᵀ) = Tr(A)`, `Tr(AB) = Tr(BA)`, `(AB)ᵀ = BᵀAᵀ`, and the vanishing double contraction of a symmetric with an antisymmetric symbol.
- A concrete `Tensor` argument is returned as a clone.

## Examples

### Basic Examples

```ts
const anti = tensor.tensorSymbol('A', [2, 2], tensor.antisymmetric([0, 1]));
const s = tensor.tensorAdd(anti, tensor.tensorTranspose(anti));
tensor.tensorReduce(s).kind; // => "zero"
const zeroTrace = tensor.tensorReduce(tensor.tensorContract(anti, [[0, 1]]));
tensor.tensorDimensions(zeroTrace); // => []
```

## See Also

[`tensorExpand`](tensorExpand.md) distributes without the symmetry step, and [`tensorSymmetry`](tensorSymmetry.md) detects the symmetry a concrete tensor declares.
