# labeledMaximum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/labeled-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/labeled-reductions.ts)

**Surfaces:** functions export

**Usage**

```ts
labeledMaximum(input: NDImage, labels?: NDImage, index?: number): number
labeledMaximum(input: NDImage, labels: NDImage, index: readonly number[]): number[]
labeledMaximum(input: NDImage, labels?: NDImage, index?: number | readonly number[]): number | number[]
```

**See Also:** [`labeledExtrema`](labeledExtrema.md) · [`labeledHistogram`](labeledHistogram.md) · [`labeledMaximumPosition`](labeledMaximumPosition.md) · [`labeledMean`](labeledMean.md) · [`labeledMedian`](labeledMedian.md) · [`labeledMinimum`](labeledMinimum.md) · [`labeledMinimumPosition`](labeledMinimumPosition.md) · [`labeledStandardDeviation`](labeledStandardDeviation.md)
<!-- END GENERATED -->

Labeled maximum reduction (SciPy `labeled_maximum` family).

## Details

- `labeledMaximum(input, labels?, index?)` returns the largest input value per label; `labels` broadcasts over the input shape, and an index list returns one value per entry.

## Examples

### Basic Examples

```ts
labeledMaximum(
  [
    [9, 8],
    [1, 2],
  ],
  [
    [1, 1],
    [2, 2],
  ],
  [1, 2]
); // => [9,2]
```

## See Also

[`labeledMinimum`](labeledMinimum.md) is the paired minimum, and [`labeledExtrema`](labeledExtrema.md) returns both.
