# raylrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
raylrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`lognrnd`](../i-q/lognrnd.md) · [`nbinrnd`](../i-q/nbinrnd.md) · [`ncfinv`](../i-q/ncfinv.md) · [`ncfpdf`](../i-q/ncfpdf.md) · [`ncfrnd`](../i-q/ncfrnd.md) · [`ncfstat`](../i-q/ncfstat.md) · [`nctinv`](../i-q/nctinv.md) · [`nctpdf`](../i-q/nctpdf.md)
<!-- END GENERATED -->

Rayleigh random numbers: `raylrnd(b, ...size)`.

## Details

- The positive scale `b` is the standard deviation of each of two independent centered normal components. Their Euclidean length has this Rayleigh law. The mean length is `b * sqrt(π / 2)`.

## Examples

### Basic Examples

Draw a row of three magnitudes with scale 2. The local seed makes the row reproducible without changing the shared stream.

```ts
raylrnd(2, 1, 3, { seed: 1 }); // => [[2.07770226405842, 3.192648120934475, 0.030249807753846756]]
```

## See Also

[`raylfit`](../../matlab-fitting/b-w/raylfit.md) fits the scale.
