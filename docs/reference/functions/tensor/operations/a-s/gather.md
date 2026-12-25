# gather

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/gather.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/gather.ts)

**Surfaces:** package root

**Usage**

```ts
gather(t: Tensor, axis: number, indices: readonly number[]): Tensor
```

<!-- END GENERATED -->

Pull slices of a tensor along one axis by index list.

## Details

- `tensor.gather(t, axis, indices)` copies the `axis` slices named by `indices` into a new `Tensor`; the output keeps every other dimension and replaces the gathered axis length with `indices.length`.
- Indices may repeat and count from the end when negative; an index outside `[0, shape[axis])` throws `RangeError`.
- The result is a `float64` tensor. When the input carries axis labels, the gathered axis label is primed (its prime level increments) so the copy no longer auto-matches the source axis in a contraction.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
]);
const g = tensor.gather(t, 0, [0, 2]);
g.shape; // => [2, 3]
Array.from(g.data); // => [1, 2, 3, 7, 8, 9]
const g2 = tensor.gather(t, 1, [1]);
g2.shape; // => [3, 1]
Array.from(g2.data); // => [2, 5, 8]
Array.from(tensor.gather(t, 0, [-1]).data); // => [7, 8, 9]
```

## See Also

[`scatter`](scatter.md) is the write-back inverse, and [`slice`](slice.md) picks a contiguous range instead of an index list.
