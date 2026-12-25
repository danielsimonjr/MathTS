# CornerFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/wolfram-neighborhood-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/wolfram-neighborhood-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
CornerFilter(image: readonly (readonly number[])[], r: GaussianScaleSpec = 2, opts: CornerFilterOptions = {}): number[][]
```

**See Also:** [`EntropyFilter`](../e/EntropyFilter.md) · [`KuwaharaFilter`](../k/KuwaharaFilter.md) · [`MaxFilter`](../m-1/MaxFilter.md) · [`MinFilter`](../m-1/MinFilter.md) · [`RidgeFilter`](../r-1/RidgeFilter.md)
<!-- END GENERATED -->

Corner measure of an image.

## Details

- `CornerFilter(image, r?, opts?)` takes Gaussian derivatives of radius `r` (standard deviation `r / 2`, default 2), averages their products over a Gaussian window and reduces the structure tensor with eigenvalues `l1 >= l2`.
- The reduction is `l2` (`'ShiTomasi'`), `l1 l2 - k (l1 + l2)^2` (`'HarrisStephens'`) or `2 l1 l2 / (l1 + l2)` (`'HarmonicMean').

## Examples

### Basic Examples

```ts
CornerFilter([
  [0, 0, 0],
  [0, 1, 0],
  [0, 0, 0],
])[1][1]; // => 0.004206862539154503
```

## See Also

[`RidgeFilter`](../r-1/RidgeFilter.md) measures a bright line instead of a corner.
