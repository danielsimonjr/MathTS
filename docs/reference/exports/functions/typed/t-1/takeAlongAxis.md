# takeAlongAxis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
takeAlongAxis(a: ArrayOpsInput, indices: ArrayOpsInput, axis: number | null = -1): NestedValues<unknown>
```

**See Also:** [`applyAlongAxis`](../a-1/applyAlongAxis.md) · [`applyOverAxes`](../a-1/applyOverAxes.md) · [`argwhere`](../a-1/argwhere.md) · [`arrayExtract`](../a-1/arrayExtract.md) · [`arrayPiecewise`](../a-2/arrayPiecewise.md) · [`arrayPlace`](../a-2/arrayPlace.md) · [`compress`](../c-3/compress.md) · [`fillDiagonal`](../f-1/fillDiagonal.md)
<!-- END GENERATED -->

Read per-slice indices along an axis, inverting `putAlongAxis` (`numpy.take_along_axis`).

## Details

- `arr` — Array input.
- [`indices`](../i-1/indices.md) — Index array with the same rank.
- `axis` — Working axis.

## Examples

### Basic Examples

```ts
takeAlongAxis(
  [
    [1, 2],
    [3, 4],
  ],
  [[0], [0]],
  1
); // => [[1], [3]]
```

## See Also

[`putAlongAxis`](../p-4/putAlongAxis.md) writes.
