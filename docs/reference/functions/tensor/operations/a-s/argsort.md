# argsort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/ndarray/public.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/ndarray/public.ts)

**Surfaces:** package root

**Usage**

```ts
argsort(t: Tensor, axis?: number | null, opts?: SortOptions): Tensor
```

**See Also:** [`argpartition`](argpartition.md) · [`conjugate`](conjugate.md) · [`einsum`](einsum.md) · [`einsumPath`](einsumPath.md) · [`partition`](partition.md) · [`searchsorted`](searchsorted.md)
<!-- END GENERATED -->

Return the stable ascending sort indices along an axis.

## Details

- `tensor.argsort(t, axis = -1, opts?)` returns an `'int32'` `Tensor` of the indices that sort each `axis` slice ascending.
- The sort is a stable merge sort with `NaN` placed last, so equal elements keep their input order. The default `axis = -1` is the last axis; passing `null` flattens first.
- `opts.kind` is accepted for NumPy compatibility (`'stable'`, `'mergesort'`, `'quicksort'`, `'heapsort'`), but MathTS always executes the same stable merge sort.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([3, 1, 4, 1, 5]);
Array.from(tensor.argsort(t).data); // => [1, 3, 0, 2, 4]
const m = tensor.Tensor.fromArray([
  [3, 1],
  [2, 2],
]);
Array.from(tensor.argsort(m, 0).data); // => [1, 0, 0, 1]
```

## See Also

[`argpartition`](argpartition.md) orders only one element per slice, and [`searchsorted`](searchsorted.md) searches a sorted axis.
