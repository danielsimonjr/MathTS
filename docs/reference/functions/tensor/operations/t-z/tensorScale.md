# tensorScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
tensorScale(factor: number, expr: TensorExpr): TensorScaleExpr
```

**See Also:** [`arrayDepth`](../a-s/arrayDepth.md) · [`arrayReduce`](../a-s/arrayReduce.md) · [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) · [`hodgeDual`](../a-s/hodgeDual.md) · [`inner`](../a-s/inner.md) · [`leviCivitaTensor`](../a-s/leviCivitaTensor.md) · [`tensorAdd`](tensorAdd.md) · [`tensorContract`](tensorContract.md)
<!-- END GENERATED -->

Build a scalar multiple of a symbolic tensor expression.

## Details

- `tensor.tensorScale(factor, expr)` returns a symbolic `{ kind: 'scale', factor, expr }` node (Wolfram scalar multiplication), which `evaluateTensorExpr` multiplies out and `tensorExpand`/`tensorReduce` fold and distribute.
- The `factor` must be a non-NaN finite number and `expr` a `TensorExpr`; a scalar multiple of a zero shape keeps the symbol dimensions.

## Examples

### Basic Examples

```ts
const a = tensor.tensorSymbol('A', [2, 2]);
const s = tensor.tensorScale(3, a);
s.kind; // => 'scale'
s.factor; // => 3
tensor.tensorDimensions(s); // => [2, 2]
```

## See Also

[`tensorAdd`](tensorAdd.md) combines terms, and [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) evaluates the scale.
