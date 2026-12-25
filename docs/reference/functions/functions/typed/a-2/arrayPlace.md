# arrayPlace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
arrayPlace(a: ArrayOpsInput, mask: ArrayOpsInput, values: ArrayOpsInput): NestedValues<unknown>
```

**See Also:** [`applyAlongAxis`](../a-1/applyAlongAxis.md) · [`applyOverAxes`](../a-1/applyOverAxes.md) · [`argwhere`](../a-1/argwhere.md) · [`arrayExtract`](../a-1/arrayExtract.md) · [`arrayPiecewise`](arrayPiecewise.md) · [`compress`](../c-3/compress.md) · [`fillDiagonal`](../f-1/fillDiagonal.md) · [`flatnonzero`](../f-1/flatnonzero.md)
<!-- END GENERATED -->

Replace the elements where a mask is true with successive values, cycling (`numpy.place`).

## Details

- `a` — Array input; returns a new nested array.
- [`mask`](../../image/m/mask.md) — Flat truth mask of the same size.
- `values` — Values written in order, cycling when shorter.

## Examples

### Basic Examples

```ts
arrayPlace([0, 0], [true, false], 7); // => [7, 0]
```

## See Also

[[`putmask`](../p-4/putmask.md)](../p-4/putmask.md) writes one value per position.
