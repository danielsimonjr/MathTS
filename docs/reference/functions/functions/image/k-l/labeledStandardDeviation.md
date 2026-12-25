# labeledStandardDeviation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/labeled-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/labeled-reductions.ts)

**Surfaces:** functions export

**Usage**

```ts
labeledStandardDeviation(input: NDImage, labels?: NDImage, index?: number): number
labeledStandardDeviation(input: NDImage, labels: NDImage, index: readonly number[]): number[]
labeledStandardDeviation(input: NDImage, labels?: NDImage, index?: number | readonly number[]): number | number[]
```

**See Also:** [`labeledExtrema`](labeledExtrema.md) · [`labeledHistogram`](labeledHistogram.md) · [`labeledMaximum`](labeledMaximum.md) · [`labeledMaximumPosition`](labeledMaximumPosition.md) · [`labeledMean`](labeledMean.md) · [`labeledMedian`](labeledMedian.md) · [`labeledMinimum`](labeledMinimum.md) · [`labeledMinimumPosition`](labeledMinimumPosition.md)
<!-- END GENERATED -->

Labeled standard-deviation reduction (SciPy `labeled_standard_deviation` family).

## Details

- `labeledStandardDeviation(input, labels?, index?)` returns the population standard deviation of each label group's values; `labels` broadcasts over the input shape, and an index list returns one value per entry.

## Examples

### Basic Examples

```ts
labeledStandardDeviation(
  [
    [3, 4],
    [3, 4],
  ],
  [
    [1, 1],
    [2, 2],
  ],
  [1]
); // => [0.5]
```

## See Also

[`labeledVariance`](labeledVariance.md) is the squared form.
