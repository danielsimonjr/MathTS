# argpartition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/ndarray/public.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/ndarray/public.ts)

**Surfaces:** package root

**Usage**

```ts
argpartition(t: Tensor, kth: number | ReadonlyArray<number>, axis?: number | null): Tensor
```

**See Also:** [`argsort`](argsort.md) · [`conjugate`](conjugate.md) · [`einsum`](einsum.md) · [`einsumPath`](einsumPath.md) · [`partition`](partition.md) · [`searchsorted`](searchsorted.md)
<!-- END GENERATED -->

Return indirect quickselect partition indices along an axis.

## Details

- `tensor.argpartition(t, kth, axis = -1)` returns an `'int32'` `Tensor` of the indices that put the `kth`-smallest value of each `axis` slice into slice position `kth`, like NumPy `ndarray.argpartition`.
- Elements before `kth` are smaller-or-equal, and elements after are greater-or-equal, but the two sides are unordered. The default `axis = -1` is the last axis; `null` flattens the tensor first.
- `kth` is one value or an array of positions; out-of-range `kth` throws.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([3, 1, 4, 1, 5]);
const r = tensor.argpartition(t, 1);
Array.from(r.data); // => [3, 1, 0, 2, 4]
Array.from(tensor.Tensor.fromArray(Array.from(r.data).map((k) => [3, 1, 4, 1, 5][k])).data); // => [1, 1, 3, 4, 5]
```

## See Also

[`partition`](partition.md) returns the values instead of the indices, and [`argsort`](argsort.md) fully sorts.
