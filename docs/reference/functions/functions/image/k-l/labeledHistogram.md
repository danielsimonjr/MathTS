# labeledHistogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/labeled-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/labeled-reductions.ts)

**Surfaces:** functions export

**Usage**

```ts
labeledHistogram(input: NDImage, min: number, max: number, bins: number, labels?: NDImage, index?: number): number[]
labeledHistogram(input: NDImage, min: number, max: number, bins: number, labels: NDImage, index: readonly number[]): number[][]
labeledHistogram(input: NDImage, min: number, max: number, bins: number, labels?: NDImage, index?: number | readonly number[]): number[] | number[][]
```

**See Also:** [`labeledExtrema`](labeledExtrema.md) · [`labeledMaximum`](labeledMaximum.md) · [`labeledMaximumPosition`](labeledMaximumPosition.md) · [`labeledMean`](labeledMean.md) · [`labeledMedian`](labeledMedian.md) · [`labeledMinimum`](labeledMinimum.md) · [`labeledMinimumPosition`](labeledMinimumPosition.md) · [`labeledStandardDeviation`](labeledStandardDeviation.md)
<!-- END GENERATED -->

Histogram of input values per label (SciPy `labeled_histogram` family).

## Details

- `labeledHistogram(input, min, max, bins, labels?, index?)` bins input values into `bins` equal bins over `[min, max]` (last bin closed) and counts per label; the value must fall inside the range to count.
- An index list returns one count array per entry; `labels` broadcasts over the input shape, and `max` must exceed `min`.

## Examples

### Basic Examples

Two bins over the full range.

```ts
labeledHistogram(
  [
    [0.5, 0.9],
    [0.2, 0.7],
  ],
  0,
  1,
  2
); // => [1,3]
```

### Scope

A label list groups per requested label.

```ts
labeledHistogram(
  [
    [0.5, 0.9],
    [0.2, 0.7],
  ],
  0,
  1,
  2,
  [
    [1, 1],
    [2, 2],
  ],
  [1]
); // => [[0,2]]
```

## See Also

[`imhist`](../i-4/imhist.md) histograms the whole image without labels.
