# wblrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
wblrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`lognrnd`](../i-q/lognrnd.md) · [`nbinrnd`](../i-q/nbinrnd.md) · [`ncfinv`](../i-q/ncfinv.md) · [`ncfpdf`](../i-q/ncfpdf.md) · [`ncfrnd`](../i-q/ncfrnd.md) · [`ncfstat`](../i-q/ncfstat.md) · [`nctinv`](../i-q/nctinv.md) · [`nctpdf`](../i-q/nctpdf.md)
<!-- END GENERATED -->

Weibull random numbers with scale `a` and shape `b`: `wblrnd(a, b, ...size)`.

## Details

- The scale `a` and shape `b` must be positive. Shape 1 gives exponential waiting times with mean `a`, while shape 2 gives the Rayleigh law with scale `a / sqrt(2)`.

## Examples

### Basic Examples

```ts
rng('default');
wblrnd(2, 1); // => 3.371813962263367
```

## See Also

[`wblfit`](../../matlab-fitting/b-w/wblfit.md) fits the parameters; [`fitacclife`](../../survival-analysis/a-s/fitacclife.md) adds the stress model.
