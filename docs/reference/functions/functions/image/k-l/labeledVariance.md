# labeledVariance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/labeled-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/labeled-reductions.ts)

**Surfaces:** functions export

**Usage**

```ts
labeledVariance(input: NDImage, labels?: NDImage, index?: number): number
labeledVariance(input: NDImage, labels: NDImage, index: readonly number[]): number[]
labeledVariance(input: NDImage, labels?: NDImage, index?: number | readonly number[]): number | number[]
```

**See Also:** [`labeledExtrema`](labeledExtrema.md) · [`labeledHistogram`](labeledHistogram.md) · [`labeledMaximum`](labeledMaximum.md) · [`labeledMaximumPosition`](labeledMaximumPosition.md) · [`labeledMean`](labeledMean.md) · [`labeledMedian`](labeledMedian.md) · [`labeledMinimum`](labeledMinimum.md) · [`labeledMinimumPosition`](labeledMinimumPosition.md)
<!-- END GENERATED -->

Labeled variance reduction (SciPy `labeled_variance` family).

## Details

- `labeledVariance(input, labels?, index?)` returns the population variance of each label group's values; `labels` broadcasts over the input shape, and an index list returns one value per entry.

## Examples

### Basic Examples

```ts
labeledVariance(
  [
    [3, 3],
    [5, 5],
  ],
  [
    [1, 1],
    [2, 2],
  ],
  [1]
); // => [0]
```

## See Also

[`labeledStandardDeviation`](labeledStandardDeviation.md) is the root of this value.
