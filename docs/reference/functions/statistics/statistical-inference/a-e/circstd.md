# circstd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/noncentral-circular-categorical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/noncentral-circular-categorical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
circstd(angles: CircularSample, opts?: CircularOptions) => number
```

**See Also:** [`circmean`](circmean.md) · [`circvar`](circvar.md) · [`cochranQ`](cochranQ.md) · [`mcnemar`](../f-q/mcnemar.md) · [`noncentralChi2CDF`](../f-q/noncentralChi2CDF.md) · [`noncentralFCDF`](../f-q/noncentralFCDF.md) · [`noncentralTCDF`](../f-q/noncentralTCDF.md) · [`vonMisesPDF`](../r-w/vonMisesPDF.md)
<!-- END GENERATED -->

Circular standard deviation `sqrt(-2 * ln(R))` over the mean resultant length `R`.

## Details

- `circstd(angles)` matches `scipy.stats.circstd` in its dispersion form: the raw `sqrt(-2 ln R)`, with no normalization, and the optional `{ high, low }` angular range with defaults `[0, 2*pi)`.
- An empty sample throws an `Error`.

## Examples

### Basic Examples

```ts
circstd([0.5, 0.6, 0.7]); // => 0.081683720902616566
```

## See Also

[`circvar`](circvar.md) returns `1 - R`; [`circmean`](circmean.md) locates the sample.
