# einsum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/ndarray/public.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/ndarray/public.ts)

**Surfaces:** package root

**Usage**

```ts
einsum(spec: EinsumSpec, ...operands: Tensor[]): Tensor
einsum(subscripts: string, ...operands: Tensor[]): Tensor
einsum(subscripts: string, operands: ReadonlyArray<Tensor>, opts?: EinsumOptions): Tensor
```

**See Also:** [`argpartition`](argpartition.md) · [`argsort`](argsort.md) · [`conjugate`](conjugate.md) · [`einsumPath`](einsumPath.md) · [`partition`](partition.md) · [`searchsorted`](searchsorted.md)
<!-- END GENERATED -->

Evaluate an Einstein summation over tensor operands.

## Details

- `tensor.einsum(subscripts, ...operands)` evaluates the NumPy 2.5.5 Einstein-summation subscript string (such as `'ij,jk->ik'`) over the `Tensor` operands. Repeated labels contract, `->` fixes the output order, and omitted `->` sums everything.
- `tensor.einsum(spec, ...operands)` with a structured `EinsumSpec` object runs the same kernels without string parsing.
- `tensor.einsum(subscripts, operands, opts?)` takes the operands as one array; `opts.optimize` picks the contraction path (`'greedy'`, `'optimal'`, `'auto'`, a precomputed `EinsumPathResult`, or `false`). The default is `'auto'` for three or more operands.

## Examples

### Basic Examples

```ts
const A = tensor.Tensor.fromArray([
  [1, 2],
  [3, 4],
]);
const B = tensor.Tensor.fromArray([
  [5, 6],
  [7, 8],
]);
Array.from(tensor.einsum('ij,jk->ik', A, B).data); // => [19, 22, 43, 50]
Array.from(tensor.einsum('ij->ji', A).data); // => [1, 3, 2, 4]
```

## See Also

[`einsumPath`](einsumPath.md) plans the path without contracting, [`contractNetwork`](<../../(root)/a-f/contractNetwork.md>) matches named indices instead of strings, and [`tensorContract`](../t-z/tensorContract.md) contracts fixed axis pairs.
