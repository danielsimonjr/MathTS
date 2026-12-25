# slice

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/slice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/slice.ts)

**Surfaces:** package root

**Usage**

```ts
slice(t: Tensor, ranges: (SliceRange | null)[]): Tensor
```

<!-- END GENERATED -->

Extract a sub-tensor with per-axis start, stop, and step ranges.

## Details

- `tensor.slice(t, ranges)` takes one `{ start, stop, step }` range (or `null` for the whole axis) per axis and returns the sub-tensor, mirroring NumPy basic slicing: negative bounds wrap once, an out-of-range bound produces an empty axis instead of an error, and a negative `step` walks backwards.
- The output shares the input buffer as a zero-copy strided view whenever possible (non-unit steps stay strided views too), and preserves the axis labels of the input axes, re-labelling a shortened axis with the same name and tags.
- The ranges array must have exactly one entry per rank.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [1, 2, 3, 4],
  [5, 6, 7, 8],
]);
const s = tensor.slice(t, [{ start: 1 }, { start: 0, stop: 4, step: 2 }]);
s.shape; // => [1, 2]
Array.from(s.data); // => [5, 7]
Array.from(tensor.slice(t, [null, { start: -1 }]).data); // => [4, 8]
const st = tensor.slice(t, [null, { start: 3, stop: -1, step: -1 }]);
Array.from(st.data); // => []
```

## See Also

[`gather`](gather.md) picks an index list instead of a contiguous range, and the `Tensor` reshape methods handle size changes.
