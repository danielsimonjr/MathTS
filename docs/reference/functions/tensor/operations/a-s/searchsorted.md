# searchsorted

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/ndarray/public.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/ndarray/public.ts)

**Surfaces:** package root

**Usage**

```ts
searchsorted(t: Tensor, v: Tensor | NestedTensorValue, side?: SearchSortedSide, sorter?: ReadonlyArray<number> | Tensor): Tensor
```

**See Also:** [`argpartition`](argpartition.md) · [`argsort`](argsort.md) · [`conjugate`](conjugate.md) · [`einsum`](einsum.md) · [`einsumPath`](einsumPath.md) · [`partition`](partition.md)
<!-- END GENERATED -->

Return the insertion indices of values inside a sorted axis.

## Details

- `tensor.searchsorted(t, v, side = 'left', sorter?)` binary-searches each value of the vector or tensor `v` in the sorted 1-D `Tensor` `t` and returns the position where it would keep the sort order, like NumPy `searchsorted`.
- `side = 'left'` (default) picks the first fitting position and `side = 'right'` the position after all equal values; `sorter` optionally supplies a permutation that sorts `t`, and is then used in place of an already-sorted `t`.
- The result is an integer-valued `Tensor` shaped like `v`.

## Examples

### Basic Examples

```ts
const s = tensor.Tensor.fromArray([1, 3, 5, 7]);
Array.from(tensor.searchsorted(s, tensor.Tensor.fromArray([4, 3, 8])).data); // => [2, 1, 4]
Array.from(tensor.searchsorted(s, tensor.Tensor.fromArray([4, 3, 8]), 'right').data); // => [2, 2, 4]
```

## See Also

[`argsort`](argsort.md) produces the sorted order that `searchsorted` assumes.
