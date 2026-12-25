# contractNetwork

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/contraction-sequence.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/contraction-sequence.ts)

**Surfaces:** package root

**Usage**

```ts
contractNetwork(tensors: ReadonlyArray<Tensor>, opts?: ContractNetworkOpts): ContractNetworkResult
```

<!-- END GENERATED -->

Contract a named-index tensor network in the optimal pairwise order.

## Details

- `tensor.contractNetwork(tensors, opts?)` contracts every matching pair of axis labels of the input `Tensor`s and returns `{ result, contractionOrder, totalFlops, intermediateSizes }`.
- `contractionOrder` lists the chosen pairwise contractions in virtual-slot space: the inputs are slots `0 … N-1`, and each intermediate takes the next free slot, so a length-`N` network produces a length-`N-1` order.
- `totalFlops` sums the pairwise cost `Dshared · DfreeL · DfreeR` along the chosen order; `intermediateSizes` records the element count of each intermediate in creation order.
- `opts.algorithm` selects the planner: `'exact'` (bitmask dynamic programming, recommended up to 16 inputs), `'greedy'` (Hendrickson–Sundaram heuristic, any size) and the default `'auto'`, which picks `'exact'` for 16 or fewer inputs and `'greedy'` above.
- `opts.maxIntermediateSize` caps the element count of each intermediate (default `2^31`); the call throws when no order stays under the cap.
- With more than one input, every tensor must carry `axisLabels`; a single tensor is returned unchanged with an empty order and zero cost.

## Examples

### Basic Examples

```ts
const i = tensor.idx(2, 'i');
const j = tensor.idx(3, 'j');
const k = tensor.idx(2, 'k');
const A = tensor.Tensor.fromArray(
  [
    [1, 2, 3],
    [4, 5, 6],
  ],
  { axisLabels: [i, j] }
);
const B = tensor.Tensor.fromArray(
  [
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  { axisLabels: [j, k] }
);
const r = tensor.contractNetwork([A, B]);
r.result.shape; // => [2, 2]
Array.from(r.result.data); // => [4, 5, 10, 11]
r.contractionOrder; // => [[0, 1]]
r.totalFlops; // => 12
```

## See Also

[`einsum`](../../operations/a-s/einsum.md) runs a fixed subscript string instead of matching labels, [`einsumPath`](../../operations/a-s/einsumPath.md) plans a path without contracting, and [`tensorContract`](../../operations/t-z/tensorContract.md) contracts axis pairs of one tensor.
