# labeledMean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/labeled-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/labeled-reductions.ts)

**Surfaces:** functions export

**Usage**

```ts
labeledMean(input: NDImage, labels?: NDImage, index?: number): number
labeledMean(input: NDImage, labels: NDImage, index: readonly number[]): number[]
labeledMean(input: NDImage, labels?: NDImage, index?: number | readonly number[]): number | number[]
```

**See Also:** [`labeledExtrema`](labeledExtrema.md) · [`labeledHistogram`](labeledHistogram.md) · [`labeledMaximum`](labeledMaximum.md) · [`labeledMaximumPosition`](labeledMaximumPosition.md) · [`labeledMedian`](labeledMedian.md) · [`labeledMinimum`](labeledMinimum.md) · [`labeledMinimumPosition`](labeledMinimumPosition.md) · [`labeledStandardDeviation`](labeledStandardDeviation.md)
<!-- END GENERATED -->

Labeled mean reduction (SciPy `labeled_mean` family).

## Details

- `labeledMean(input, labels?, index?)` returns one mean per label: all pixels when `labels` is omitted, where `labels > 0` for a bare label array, or per requested index; `labels` broadcasts over the input shape (trailing singleton axes).
- An index list returns one value per entry in the order asked.

## Examples

### Basic Examples

```ts
labeledMean(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 1],
    [2, 2],
  ],
  [1, 2]
); // => [1.5,3.5]
```

## See Also

[`labeledSum`](labeledSum.md) and [`labeledVariance`](labeledVariance.md) are the sibling reductions.
