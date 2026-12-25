# labeledMedian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/labeled-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/labeled-reductions.ts)

**Surfaces:** functions export

**Usage**

```ts
labeledMedian(input: NDImage, labels?: NDImage, index?: number): number
labeledMedian(input: NDImage, labels: NDImage, index: readonly number[]): number[]
labeledMedian(input: NDImage, labels?: NDImage, index?: number | readonly number[]): number | number[]
```

**See Also:** [`labeledExtrema`](labeledExtrema.md) · [`labeledHistogram`](labeledHistogram.md) · [`labeledMaximum`](labeledMaximum.md) · [`labeledMaximumPosition`](labeledMaximumPosition.md) · [`labeledMean`](labeledMean.md) · [`labeledMinimum`](labeledMinimum.md) · [`labeledMinimumPosition`](labeledMinimumPosition.md) · [`labeledStandardDeviation`](labeledStandardDeviation.md)
<!-- END GENERATED -->

Labeled median reduction (SciPy `labeled_median` family).

## Details

- `labeledMedian(input, labels?, index?)` sorts each label group's membership and takes the middle element (upper-middle for even counts).
- `labels` broadcasts over the input shape; an index list returns one value per entry.

## Examples

### Basic Examples

```ts
labeledMedian(
  [
    [9, 8],
    [1, 2],
  ],
  [
    [1, 1],
    [2, 2],
  ],
  [1, 2]
); // => [8.5,1.5]
```

## See Also

[`labeledMean`](labeledMean.md) is the average form.
