# labeledMinimumPosition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/labeled-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/labeled-reductions.ts)

**Surfaces:** functions export

**Usage**

```ts
labeledMinimumPosition(input: NDImage, labels?: NDImage, index?: number): number[]
labeledMinimumPosition(input: NDImage, labels: NDImage, index: readonly number[]): number[][]
labeledMinimumPosition(input: NDImage, labels?: NDImage, index?: number | readonly number[]): number[] | number[][]
```

**See Also:** [`labeledExtrema`](labeledExtrema.md) · [`labeledHistogram`](labeledHistogram.md) · [`labeledMaximum`](labeledMaximum.md) · [`labeledMaximumPosition`](labeledMaximumPosition.md) · [`labeledMean`](labeledMean.md) · [`labeledMedian`](labeledMedian.md) · [`labeledMinimum`](labeledMinimum.md) · [`labeledStandardDeviation`](labeledStandardDeviation.md)
<!-- END GENERATED -->

Multi-index of each label's smallest value (SciPy `labeled_minimum` + position).

## Details

- `labeledMinimumPosition(input, labels?, index?)` returns the flat row-major position of the FIRST smallest value per label, as per-axis coordinate tuples; `labels` broadcasts over the input shape.
- A label with no pixels gives `NaN` entries.

## Examples

### Basic Examples

```ts
labeledMinimumPosition(
  [
    [9, 8],
    [1, 2],
  ],
  [
    [1, 1],
    [2, 2],
  ],
  [1, 2]
); // => [[0,1],[1,0]]
```

## See Also

[`labeledMaximumPosition`](labeledMaximumPosition.md) is the paired max, and [`labeledExtrema`](labeledExtrema.md) bundles all four.
