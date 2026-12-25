# labeledExtrema

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/labeled-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/labeled-reductions.ts)

**Surfaces:** functions export

**Usage**

```ts
labeledExtrema(input: NDImage, labels?: NDImage, index?: number): LabeledExtrema
labeledExtrema(input: NDImage, labels: NDImage, index: readonly number[]): LabeledExtrema[]
labeledExtrema(input: NDImage, labels?: NDImage, index?: number | readonly number[]): LabeledExtrema | LabeledExtrema[]
```

**See Also:** [`labeledHistogram`](labeledHistogram.md) · [`labeledMaximum`](labeledMaximum.md) · [`labeledMaximumPosition`](labeledMaximumPosition.md) · [`labeledMean`](labeledMean.md) · [`labeledMedian`](labeledMedian.md) · [`labeledMinimum`](labeledMinimum.md) · [`labeledMinimumPosition`](labeledMinimumPosition.md) · [`labeledStandardDeviation`](labeledStandardDeviation.md)
<!-- END GENERATED -->

Minimum, maximum and their positions per label (SciPy `labeled_extrema`-family bundle).

## Details

- `labeledExtrema(input, labels?, index?)` returns one `{ min, max, minPosition, maxPosition }` record per label (or per requested index); positions are per-axis tuples of the FIRST extremal value.
- `labels` broadcasts over the input shape; a label with no pixels holds `NaN` entries.

## Examples

### Basic Examples

```ts
labeledExtrema(
  [
    [9, 8],
    [1, 2],
  ],
  [
    [1, 1],
    [2, 2],
  ],
  [1, 2]
); // => [{"min":8,"max":9,"minPosition":[0,1],"maxPosition":[0,0]},{"min":1,"max":2,"minPosition":[1,0],"maxPosition":[1,1]}]
```

## See Also

[`labeledMinimum`](labeledMinimum.md) and [`labeledMaximum`](labeledMaximum.md) are the plain-value forms.
