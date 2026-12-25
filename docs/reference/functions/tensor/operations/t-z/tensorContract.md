# tensorContract

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
tensorContract(input: Tensor, pairs: ReadonlyArray<readonly [number, number]>): Tensor
tensorContract(input: TensorExpr, pairs: ReadonlyArray<readonly [number, number]>): TensorContractExpr
```

**See Also:** [`arrayDepth`](../a-s/arrayDepth.md) · [`arrayReduce`](../a-s/arrayReduce.md) · [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) · [`hodgeDual`](../a-s/hodgeDual.md) · [`inner`](../a-s/inner.md) · [`leviCivitaTensor`](../a-s/leviCivitaTensor.md) · [`tensorAdd`](tensorAdd.md) · [`tensorDimensions`](tensorDimensions.md)
<!-- END GENERATED -->

Contract axis pairs of a tensor or of a symbolic expression.

## Details

- `tensor.tensorContract(t, pairs)` sums each axis pair of the `Tensor` `t` over the equal pair dimensions and returns the contracted `Tensor` (Wolfram `TensorContract[tensor, pairs]`). With no pairs the input is returned cloned.
- Pairs are 2-tuples `[a, b]` of 0-based axes; negative axes wrap, an axis used twice throws, mismatched pair dimensions throw, and the implementation routes through the einsum kernel.
- For a symbolic `TensorExpr` argument the same pairs build a `{ kind: 'contract' }` expression node instead of a number, to be evaluated by `evaluateTensorExpr`.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [1, 2],
  [3, 4],
]);
const trace = tensor.tensorContract(t, [[0, 1]]);
trace.shape; // => []
Array.from(trace.data); // => [5]
const cube = tensor.Tensor.fromArray([
  [
    [1, 2],
    [3, 4],
  ],
  [
    [5, 6],
    [7, 8],
  ],
]);
const partial = tensor.tensorContract(cube, [[1, 2]]);
partial.shape; // => [2]
Array.from(partial.data); // => [5, 13]
const a = tensor.tensorSymbol('A', [2, 2]);
tensor.tensorDimensions(tensor.tensorContract(a, [[0, 1]])); // => []
```

## See Also

[`einsum`](../a-s/einsum.md) contracts several operands in one subscript, [`contractNetwork`](<../../(root)/a-f/contractNetwork.md>) finds the order for a labelled network, and [`tensorTranspose`](tensorTranspose.md) moves the axes first.
