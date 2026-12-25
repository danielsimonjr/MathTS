# tensorTranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
tensorTranspose(input: Tensor, perm?: ReadonlyArray<number>, opts?: TensorTransposeOptions): Tensor
tensorTranspose(input: TensorExpr, perm?: ReadonlyArray<number>, opts?: TensorTransposeOptions): TensorTransposeExpr
```

**See Also:** [`arrayDepth`](../a-s/arrayDepth.md) · [`arrayReduce`](../a-s/arrayReduce.md) · [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) · [`hodgeDual`](../a-s/hodgeDual.md) · [`inner`](../a-s/inner.md) · [`leviCivitaTensor`](../a-s/leviCivitaTensor.md) · [`tensorAdd`](tensorAdd.md) · [`tensorContract`](tensorContract.md)
<!-- END GENERATED -->

Transpose a tensor or build transposed tensor expressions.

## Details

- `tensor.tensorTranspose(t, perm?, opts?)` returns the transposed `Tensor`; the default permutation reverses the axes, and an explicit `perm` is a full 0-based permutation (a zero-copy view through the `Tensor.transpose` kernel).
- `opts.convention` picks the permutation reading: `'numpy'` (default) reads output axis `k` from input axis `perm[k]`, matching `Tensor.transpose`, while `'wolfram'` reads input axis `k` into output axis `perm[k]`, the inverse convention of Wolfram `TensorTranspose`.
- For a symbolic `TensorExpr` argument the call builds a `{ kind: 'transpose' }` expression node with the same convention, for `tensorExpand`, `tensorReduce` and `evaluateTensorExpr`.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [1, 2, 3],
  [4, 5, 6],
]);
Array.from(tensor.tensorTranspose(t).data); // => [1, 4, 2, 5, 3, 6]
Array.from(tensor.tensorTranspose(t, [1, 0]).data); // => [1, 4, 2, 5, 3, 6]
const w = tensor.tensorTranspose(t, [0, 1], { convention: 'wolfram' });
Array.from(w.data); // => [1, 2, 3, 4, 5, 6]
const a = tensor.tensorSymbol('A', [2, 3]);
tensor.tensorDimensions(tensor.tensorTranspose(a)); // => [3, 2]
```

## See Also

[`tensorContract`](tensorContract.md) sums axis pairs after a transpose, and [`tensorReduce`](tensorReduce.md) knows `Tr(Aᵀ) = Tr(A)`.
