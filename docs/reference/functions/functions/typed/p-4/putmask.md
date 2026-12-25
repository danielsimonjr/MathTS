# putmask

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
putmask(a: ArrayOpsInput, mask: ArrayOpsInput, values: ArrayOpsInput): NestedValues<unknown>
```

**See Also:** [`applyAlongAxis`](../a-1/applyAlongAxis.md) · [`applyOverAxes`](../a-1/applyOverAxes.md) · [`argwhere`](../a-1/argwhere.md) · [`arrayExtract`](../a-1/arrayExtract.md) · [`arrayPiecewise`](../a-2/arrayPiecewise.md) · [`arrayPlace`](../a-2/arrayPlace.md) · [`compress`](../c-3/compress.md) · [`fillDiagonal`](../f-1/fillDiagonal.md)
<!-- END GENERATED -->

Replace the elements where a mask is true, values cycling when shorter (`numpy.putmask`).

## Details

- `a` — Array input; returns a new nested array.
- [`mask`](../../image/m/mask.md) — Truth mask of the same size.
- `values` — Written value per true position (cycled when shorter).

## Examples

### Basic Examples

```ts
putmask([1, 2], [true, false], 9); // => [9, 2]
```

## See Also

[`arrayPlace`](../a-2/arrayPlace.md) writes successive values.
