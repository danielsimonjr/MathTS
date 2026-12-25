# put

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
put(a: ArrayOpsInput, indices: ArrayOpsInput, values: ArrayOpsInput, options?: { mode?: IndexingMode }): NestedValues<unknown>
```

**See Also:** [`applyAlongAxis`](../a-1/applyAlongAxis.md) · [`applyOverAxes`](../a-1/applyOverAxes.md) · [`argwhere`](../a-1/argwhere.md) · [`arrayExtract`](../a-1/arrayExtract.md) · [`arrayPiecewise`](../a-2/arrayPiecewise.md) · [`arrayPlace`](../a-2/arrayPlace.md) · [`compress`](../c-3/compress.md) · [`fillDiagonal`](../f-1/fillDiagonal.md)
<!-- END GENERATED -->

Write values into flat positions (`numpy.put`), returning a new nested array.

## Details

- `a` — Array input.
- [`indices`](../i-1/indices.md) — Flat positions.
- `v` — One value or values cycled over the positions.

## Examples

### Basic Examples

```ts
put([1, 2, 3], [0, 2], 9); // => [9, 2, 9]
```

## See Also

[[`putmask`](putmask.md)](putmask.md) selects positions by mask, [[`take`](../t-1/take.md)](../t-1/take.md) reads.
