# circmean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/noncentral-circular-categorical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/noncentral-circular-categorical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
circmean(angles: CircularSample, opts?: CircularOptions) => number
```

**See Also:** [`circstd`](circstd.md) · [`circvar`](circvar.md) · [`cochranQ`](cochranQ.md) · [`mcnemar`](../f-q/mcnemar.md) · [`noncentralChi2CDF`](../f-q/noncentralChi2CDF.md) · [`noncentralFCDF`](../f-q/noncentralFCDF.md) · [`noncentralTCDF`](../f-q/noncentralTCDF.md) · [`vonMisesPDF`](../r-w/vonMisesPDF.md)
<!-- END GENERATED -->

Circular (angular) mean, mapped back into `[low, high)`.

## Details

- `circmean(angles)` computes `atan2(Sum sin(theta), Sum cos(theta))` over the rescaled angles, so values that wrap the circle combine properly: the mean of `6.2` close to `2*pi` and of `0.1` is close to `0`, not close to `3`.
- The optional options set the angular range: `{ high, low }` with defaults `[0, 2*pi)`; a different range rescales the angles before the sums and the result back after.
- A `VectorMatrix` input takes its vector form.

## Examples

### Basic Examples

```ts
circmean([0.1, 0.2, 6.2]); // => 0.0723638035736
circmean([1, 2, 3]); // => 2
```

## See Also

[`circvar`](circvar.md) and [`circstd`](circstd.md) measure the spread of the same sample; [`vonMisesPDF`](../r-w/vonMisesPDF.md) is the circular distribution law.
