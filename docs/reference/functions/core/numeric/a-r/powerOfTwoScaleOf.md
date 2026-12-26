# powerOfTwoScaleOf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
powerOfTwoScaleOf(...arrays: ArrayLike<number>[]): number
```

**See Also:** [`divideByScale`](divideByScale.md) · [`extrema`](extrema.md) · [`neumaierCumsum`](neumaierCumsum.md) · [`neumaierSum`](neumaierSum.md) · [`pairwiseDot`](pairwiseDot.md) · [`pairwiseDotChecked`](pairwiseDotChecked.md) · [`pairwiseSum`](pairwiseSum.md) · [`pairwiseSumChecked`](pairwiseSumChecked.md)
<!-- END GENERATED -->

The exact power-of-2 scale of a dataset.

## Details

- `powerOfTwoScaleOf(...arrays)` returns the power of 2 below the largest absolute value over all given arrays, so dividing the data by the scale leaves the largest value in `[1, 2)`.
- After the division, two distinct values differ by at least 2^-53 relative, so a sum of squared deviations is either `0` (equal values) or well inside the safe sum-of-squares range.
- A non-finite value (NaN or Infinity) or an all-zero dataset returns `1`: a NaN or an infinite value keeps its plain result, and 0 needs no scale.
- Several arrays share one scale on purpose — the statistics of one unit are computed on one scaled copy.

## Options

- None.

## Examples

### Basic Examples

```ts
powerOfTwoScaleOf([1, 2, 3], [4, 5]); // => 4
powerOfTwoScaleOf([1, NaN]); // => 1
```

## See Also

[`divideByScale`](divideByScale.md) applies the scale, and [`powerOfTwoBelow`](powerOfTwoBelow.md) is the single-number form.
