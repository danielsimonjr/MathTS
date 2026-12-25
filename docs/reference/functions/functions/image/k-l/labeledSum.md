# labeledSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/labeled-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/labeled-reductions.ts)

**Surfaces:** functions export

**Usage**

```ts
labeledSum(input: NDImage, labels?: NDImage, index?: number): number
labeledSum(input: NDImage, labels: NDImage, index: readonly number[]): number[]
labeledSum(input: NDImage, labels?: NDImage, index?: number | readonly number[]): number | number[]
```

**See Also:** [`labeledExtrema`](labeledExtrema.md) · [`labeledHistogram`](labeledHistogram.md) · [`labeledMaximum`](labeledMaximum.md) · [`labeledMaximumPosition`](labeledMaximumPosition.md) · [`labeledMean`](labeledMean.md) · [`labeledMedian`](labeledMedian.md) · [`labeledMinimum`](labeledMinimum.md) · [`labeledMinimumPosition`](labeledMinimumPosition.md)
<!-- END GENERATED -->

Labeled sum reduction (SciPy `labeled_sum` family).

## Details

- `labeledSum(input, labels?, index?)` returns one sum per label: the whole input without labels, where `labels > 0` for a bare label array, or per requested index; `labels` broadcasts over the input shape.

## Examples

### Basic Examples

```ts
labeledSum(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 1],
    [2, 2],
  ],
  1
); // => 3
```

## See Also

[`labeledMean`](labeledMean.md) and [`labeledMedian`](labeledMedian.md) are the sibling reductions, and [`sumLabels`](../s-v/sumLabels.md) is the Mathcad surface.
