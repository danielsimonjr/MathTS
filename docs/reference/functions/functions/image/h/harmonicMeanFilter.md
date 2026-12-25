# harmonicMeanFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/neighborhood-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/neighborhood-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
harmonicMeanFilter<T extends FilterableData>(data: T, radius: number = 1): T
```

**See Also:** [`commonestFilter`](../c/commonestFilter.md) · [`imageFilter`](../i-2/imageFilter.md) · [`rangeFilter`](../r/rangeFilter.md) · [`standardDeviationFilter`](../s-v/standardDeviationFilter.md)
<!-- END GENERATED -->

Local harmonic mean over a box window (Wolfram harmonic-mean filter).

## Details

- `harmonicMeanFilter(data, radius?)` writes `n / sum(1 / x)` over each window (default radius `1`); values must be non-negative, zero windows propagate `NaN`.

## Examples

### Basic Examples

Mostly ones and one 3.

```ts
harmonicMeanFilter(
  [
    [1, 1],
    [1, 3],
  ],
  1
); // => [[1.2,1.2],[1.2,1.2]]
```

## See Also

[`commonestFilter`](../c/commonestFilter.md) is the mode alternative.
