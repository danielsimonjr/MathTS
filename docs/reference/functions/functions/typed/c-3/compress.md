# compress

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
compress(condition: ArrayOpsInput, a: ArrayOpsInput, axis?: number | null): NestedValues<unknown>
```

**See Also:** [`applyAlongAxis`](../a-1/applyAlongAxis.md) · [`applyOverAxes`](../a-1/applyOverAxes.md) · [`argwhere`](../a-1/argwhere.md) · [`arrayExtract`](../a-1/arrayExtract.md) · [`arrayPiecewise`](../a-2/arrayPiecewise.md) · [`arrayPlace`](../a-2/arrayPlace.md) · [`fillDiagonal`](../f-1/fillDiagonal.md) · [`flatnonzero`](../f-1/flatnonzero.md)
<!-- END GENERATED -->

Select the elements where a condition is true (`numpy.compress`).

## Details

- `condition` — Truth mask along the working axis.
- `a` — Array input.
- `axis` — Working axis (default 0).

## Examples

### Basic Examples

```ts
compress([true, false, true], [1, 2, 3]); // => [1, 3]
```

## See Also

[[`take`](../t-1/take.md)](../t-1/take.md) indexes by position.
