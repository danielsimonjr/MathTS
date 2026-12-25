# circvar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/noncentral-circular-categorical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/noncentral-circular-categorical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
circvar(angles: CircularSample, opts?: CircularOptions) => number
```

**See Also:** [`circmean`](circmean.md) · [`circstd`](circstd.md) · [`cochranQ`](cochranQ.md) · [`mcnemar`](../f-q/mcnemar.md) · [`noncentralChi2CDF`](../f-q/noncentralChi2CDF.md) · [`noncentralFCDF`](../f-q/noncentralFCDF.md) · [`noncentralTCDF`](../f-q/noncentralTCDF.md) · [`vonMisesPDF`](../r-w/vonMisesPDF.md)
<!-- END GENERATED -->

Circular variance `1 - R`, where `R` is the mean resultant length.

## Details

- `circvar(angles)` builds the resultant vector `Sum cos(theta) + i Sum sin(theta)`, takes its length over the sample size as `R in [0, 1]`, and returns `1 - R in [0, 1]`; `R = 1` (every angle equal) gives `0`.
- The optional options set the angular range `{ high, low }` with defaults `[0, 2*pi)`.
- An empty sample throws an `Error`.

## Examples

### Basic Examples

```ts
circvar([0.5, 0.6, 0.7]); // => 0.00333055648132
circvar([0, Math.PI, Math.PI]); // => 0.6666666666666666
```

## See Also

[`circstd`](circstd.md) transforms the same `R` into an angular standard deviation; [`circmean`](circmean.md) locates the sample on the circle.
