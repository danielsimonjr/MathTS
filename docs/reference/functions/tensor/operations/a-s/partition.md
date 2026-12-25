# partition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/ndarray/public.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/ndarray/public.ts)

**Surfaces:** package root

**Usage**

```ts
partition(t: Tensor, kth: number | ReadonlyArray<number>, axis?: number | null): Tensor
```

**See Also:** [`argpartition`](argpartition.md) · [`argsort`](argsort.md) · [`conjugate`](conjugate.md) · [`einsum`](einsum.md) · [`einsumPath`](einsumPath.md) · [`searchsorted`](searchsorted.md)
<!-- END GENERATED -->

Partition a copy of a tensor along an axis at the kth position.

## Details

- `tensor.partition(t, kth, axis = -1)` returns a copy of `t` in which, per `axis` slice, the `kth`-smallest value sits at slice position `kth`: smaller elements first, larger after, each side unordered (NumPy `ndarray.partition`).
- The default `axis = -1` is the last axis; `null` flattens first. `kth` is one position or an array of positions; out-of-range `kth` throws.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([3, 1, 4, 1, 5]);
Array.from(tensor.partition(t, 1).data); // => [1, 1, 3, 4, 5]
Array.from(tensor.partition(t, [0, 2]).data); // => [1, 1, 3, 5, 4]
```

## See Also

[`argpartition`](argpartition.md) returns the index permutation instead of the values, and [`argsort`](argsort.md) sorts fully.
