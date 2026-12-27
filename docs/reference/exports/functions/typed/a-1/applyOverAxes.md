# applyOverAxes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
applyOverAxes(fn: (array: NestedValues<unknown>, axis: number) => unknown, a: ArrayOpsInput, axes: number | readonly number[]): NestedValues<unknown>
```

**See Also:** [`applyAlongAxis`](applyAlongAxis.md) · [`argwhere`](argwhere.md) · [`arrayExtract`](arrayExtract.md) · [`arrayPiecewise`](../a-2/arrayPiecewise.md) · [`arrayPlace`](../a-2/arrayPlace.md) · [`compress`](../c-3/compress.md) · [`fillDiagonal`](../f-1/fillDiagonal.md) · [`flatnonzero`](../f-1/flatnonzero.md)
<!-- END GENERATED -->

Apply a function over several axes in turn (`numpy.apply_over_axes`).

## Details

- `func` — Called as `func(result, axis)` and must return an array of the same rank; each reduced axis comes back with length 1.

## Examples

### Basic Examples

```ts
applyOverAxes((s, a) => s, [[1, 2]], 0); // => [[1, 2]]
```

## See Also

[`applyAlongAxis`](applyAlongAxis.md) gives 1-D slices.
