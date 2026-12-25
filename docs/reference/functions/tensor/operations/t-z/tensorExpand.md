# tensorExpand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
tensorExpand(expr: Tensor): Tensor
tensorExpand(expr: TensorExpr): TensorExpr
```

**See Also:** [`arrayDepth`](../a-s/arrayDepth.md) · [`arrayReduce`](../a-s/arrayReduce.md) · [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) · [`hodgeDual`](../a-s/hodgeDual.md) · [`inner`](../a-s/inner.md) · [`leviCivitaTensor`](../a-s/leviCivitaTensor.md) · [`tensorAdd`](tensorAdd.md) · [`tensorContract`](tensorContract.md)
<!-- END GENERATED -->

Expand products, contractions, and transposes over sums symbolically.

## Details

- `tensor.tensorExpand(expr)` rewrites a symbolic `TensorExpr` into an expanded sum of canonical monomials: scale factors multiply through sums, products distribute over sums, and like symbols merge, so `2 · (A + B)` expands to `2A + 2B`.
- The result stays a valid `TensorExpr` tree whose dimensions match the input, and a concrete `Tensor` argument is returned as a clone.

## Examples

### Basic Examples

```ts
const a = tensor.tensorSymbol('A', [2, 2]);
const b = tensor.tensorSymbol('B', [2, 2]);
const s = tensor.tensorExpand(tensor.tensorScale(2, tensor.tensorAdd(a, b)));
s.kind; // => 'add'
tensor.tensorDimensions(s); // => [2, 2]
const cl = tensor.tensorExpand(
  tensor.Tensor.fromArray([
    [1, 2],
    [3, 4],
  ])
);
Array.from(cl.data); // => [1, 2, 3, 4]
```

## See Also

[`tensorReduce`](tensorReduce.md) applies the symmetry rules on top of expansion, and [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) evaluates the result.
