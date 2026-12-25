# take

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
take(a: ArrayOpsInput, indices: ArrayOpsInput, axis?: number | null | TakeOptions, options?: TakeOptions): NestedValues<unknown>
```

**See Also:** [`applyAlongAxis`](../a-1/applyAlongAxis.md) · [`applyOverAxes`](../a-1/applyOverAxes.md) · [`argwhere`](../a-1/argwhere.md) · [`arrayExtract`](../a-1/arrayExtract.md) · [`arrayPiecewise`](../a-2/arrayPiecewise.md) · [`arrayPlace`](../a-2/arrayPlace.md) · [`compress`](../c-3/compress.md) · [`fillDiagonal`](../f-1/fillDiagonal.md)
<!-- END GENERATED -->

Take elements by index along an axis (`numpy.take`).

## Details

- `a` — Array input.
- [`indices`](../i-1/indices.md) — Indices (negative wrap).
- `axis` — Working axis; `null` uses the flat array.

## Examples

### Basic Examples

```ts
take([10, 20, 30], [0, 2]); // => [10, 30]
```

## See Also

[`takeAlongAxis`](takeAlongAxis.md) reads per-slice indices, [[`compress`](../c-3/compress.md)](../c-3/compress.md) selects by mask.
