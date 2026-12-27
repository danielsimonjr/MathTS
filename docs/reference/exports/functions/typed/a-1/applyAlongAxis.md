# applyAlongAxis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
applyAlongAxis<T = number>(fn: (slice: T[]) => unknown, axis: number, a: ArrayOpsInput): NestedValues<unknown>
```

**See Also:** [`applyOverAxes`](applyOverAxes.md) · [`argwhere`](argwhere.md) · [`arrayExtract`](arrayExtract.md) · [`arrayPiecewise`](../a-2/arrayPiecewise.md) · [`arrayPlace`](../a-2/arrayPlace.md) · [`compress`](../c-3/compress.md) · [`fillDiagonal`](../f-1/fillDiagonal.md) · [`flatnonzero`](../f-1/flatnonzero.md)
<!-- END GENERATED -->

Apply a function to 1-D slices along an axis (`numpy.apply_along_axis`).

## Details

- `func` — Called with each slice as an array and returns anything.
- `axis` — Working axis.
- `arr` — Array input.

## Examples

### Basic Examples

```ts
applyAlongAxis((x) => x[0] + x[x.length - 1], 1, [[1, 5]]); // => [6]
```

## See Also

[`applyOverAxes`](applyOverAxes.md) works over whole axes.
