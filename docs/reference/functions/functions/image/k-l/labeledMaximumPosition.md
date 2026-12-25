# labeledMaximumPosition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/labeled-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/labeled-reductions.ts)

**Surfaces:** functions export

**Usage**

```ts
labeledMaximumPosition(input: NDImage, labels?: NDImage, index?: number): number[]
labeledMaximumPosition(input: NDImage, labels: NDImage, index: readonly number[]): number[][]
labeledMaximumPosition(input: NDImage, labels?: NDImage, index?: number | readonly number[]): number[] | number[][]
```

**See Also:** [`labeledExtrema`](labeledExtrema.md) · [`labeledHistogram`](labeledHistogram.md) · [`labeledMaximum`](labeledMaximum.md) · [`labeledMean`](labeledMean.md) · [`labeledMedian`](labeledMedian.md) · [`labeledMinimum`](labeledMinimum.md) · [`labeledMinimumPosition`](labeledMinimumPosition.md) · [`labeledStandardDeviation`](labeledStandardDeviation.md)
<!-- END GENERATED -->

Multi-index of each label's largest value (SciPy `labeled_maximum` + position).

## Details

- `labeledMaximumPosition(input, labels?, index?)` returns the flat row-major position of the FIRST largest value per label, as per-axis coordinate tuples; `labels` broadcasts over the input shape.
- A label with no pixels gives `NaN` entries.

## Examples

### Basic Examples

```ts
labeledMaximumPosition(
  [
    [9, 8],
    [1, 2],
  ],
  [
    [1, 1],
    [2, 2],
  ],
  [1, 2]
); // => [[0,0],[1,1]]
```

## See Also

[`labeledMinimumPosition`](labeledMinimumPosition.md) is the paired min, and [`labeledExtrema`](labeledExtrema.md) bundles all four.
