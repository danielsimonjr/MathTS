# scatter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/scatter.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/scatter.ts)

**Surfaces:** package root

**Usage**

```ts
scatter(t: Tensor, axis: number, indices: readonly number[], updates: Tensor, opts?: ScatterOpts): Tensor
```

<!-- END GENERATED -->

Write updates into a copy of a tensor along one axis.

## Details

- `tensor.scatter(t, axis, indices, updates, opts?)` copies `t` and replaces, position by position, the `axis` slice named by `indices[i]` with the `axis` slice `i` of `updates` (NumPy `put_along_axis`).
- `updates` must match the rank of `t`, have every non-`axis` dimension equal, and have exactly `indices.length` elements along `axis`.
- Duplicated indices overwrite each other, last wins. `opts.reduce: 'add'` accumulates the update on top of the existing value instead of overwriting.
- The result is a `float64` tensor with the exact shape of `t`, and an index outside `[0, shape[axis])` throws `RangeError`.

## Examples

### Basic Examples

```ts
const dst = tensor.Tensor.fromArray([
  [0, 0],
  [0, 0],
  [0, 0],
]);
const upd = tensor.Tensor.fromArray([
  [1, 2],
  [3, 4],
]);
const r = tensor.scatter(dst, 0, [0, 2], upd);
r.shape; // => [3, 2]
Array.from(r.data); // => [1, 2, 0, 0, 3, 4]
const s = tensor.scatter(dst, 0, [1, 1], upd, { reduce: 'add' });
Array.from(s.data); // => [0, 0, 4, 6, 0, 0]
```

## See Also

[`gather`](gather.md) reads the same index list out of a tensor.
