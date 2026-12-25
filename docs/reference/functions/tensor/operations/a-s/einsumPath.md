# einsumPath

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/ndarray/public.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/ndarray/public.ts)

**Surfaces:** package root

**Usage**

```ts
einsumPath(subscripts: string, operands: ReadonlyArray<Tensor | ReadonlyArray<number>>, opts?: EinsumPathOptions): EinsumPathResult
```

**See Also:** [`argpartition`](argpartition.md) · [`argsort`](argsort.md) · [`conjugate`](conjugate.md) · [`einsum`](einsum.md) · [`partition`](partition.md) · [`searchsorted`](searchsorted.md)
<!-- END GENERATED -->

Plan the contraction path of an einsum expression without evaluating it.

## Details

- `tensor.einsumPath(subscripts, operands, opts?)` returns an `EinsumPathResult` for the NumPy subscript string: `path` lists the operand-index steps in NumPy's dynamic-pop convention, `steps` records each step's subscript, shapes and FLOP cost, and `naiveCost` / `optCost` / `speedup` compare the naive and optimized total.
- `opts.optimize` sets the strategy: `'greedy'` (default), `'optimal'`, `'auto'`, or `true`/`false`.
- The result `toString()` renders the NumPy-style summary block.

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
const p = tensor.einsumPath('ij,jk->ik', [A, B]);
p.path; // => [[0, 1]]
p.outputShape; // => [2, 2]
p.speedup; // => 1
```

## See Also

[`einsum`](einsum.md) evaluates the same subscript string, and [`contractNetwork`](<../../(root)/a-f/contractNetwork.md>) plans a labelled network instead of a subscript plan.
