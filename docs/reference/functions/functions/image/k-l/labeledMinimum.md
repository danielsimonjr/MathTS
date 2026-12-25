# labeledMinimum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/labeled-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/labeled-reductions.ts)

**Surfaces:** functions export

**Usage**

```ts
labeledMinimum(input: NDImage, labels?: NDImage, index?: number): number
labeledMinimum(input: NDImage, labels: NDImage, index: readonly number[]): number[]
labeledMinimum(input: NDImage, labels?: NDImage, index?: number | readonly number[]): number | number[]
```

**See Also:** [`labeledExtrema`](labeledExtrema.md) · [`labeledHistogram`](labeledHistogram.md) · [`labeledMaximum`](labeledMaximum.md) · [`labeledMaximumPosition`](labeledMaximumPosition.md) · [`labeledMean`](labeledMean.md) · [`labeledMedian`](labeledMedian.md) · [`labeledMinimumPosition`](labeledMinimumPosition.md) · [`labeledStandardDeviation`](labeledStandardDeviation.md)
<!-- END GENERATED -->

Labeled minimum reduction (SciPy `labeled_minimum` family).

## Details

- `labeledMinimum(input, labels?, index?)` returns the smallest input value per label; `labels` broadcasts over the input shape, and an index list returns one value per entry.

## Examples

### Basic Examples

```ts
labeledMinimum(
  [
    [9, 8],
    [1, 2],
  ],
  [
    [1, 1],
    [2, 2],
  ],
  [1, 2]
); // => [8,1]
```

## See Also

[`labeledMaximum`](labeledMaximum.md) is the paired maximum, and [`labeledExtrema`](labeledExtrema.md) returns both.
