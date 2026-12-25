# putAlongAxis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
putAlongAxis(a: ArrayOpsInput, indices: ArrayOpsInput, values: ArrayOpsInput, axis: number | null): NestedValues<unknown>
```

**See Also:** [`applyAlongAxis`](../a-1/applyAlongAxis.md) · [`applyOverAxes`](../a-1/applyOverAxes.md) · [`argwhere`](../a-1/argwhere.md) · [`arrayExtract`](../a-1/arrayExtract.md) · [`arrayPiecewise`](../a-2/arrayPiecewise.md) · [`arrayPlace`](../a-2/arrayPlace.md) · [`compress`](../c-3/compress.md) · [`fillDiagonal`](../f-1/fillDiagonal.md)
<!-- END GENERATED -->

Write values into slices along an axis (`numpy.put_along_axis`).

## Details

- `arr` — Array input.
- [`indices`](../i-1/indices.md) — Per-slice indices along the axis.
- `values` — Values written.
- `axis` — Working axis.

## Examples

### Basic Examples

```ts
putAlongAxis(
  [
    [10, 30, 20],
    [60, 40, 50],
  ],
  [[1], [0]],
  99,
  1
); // => [[10, 99, 20], [99, 40, 50]]
```

## See Also

[[`put`](put.md)](put.md) writes flat positions, [`takeAlongAxis`](../t-1/takeAlongAxis.md) reads.
