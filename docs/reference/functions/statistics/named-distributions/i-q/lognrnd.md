# lognrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
lognrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md) · [`nctrnd`](nctrnd.md)
<!-- END GENERATED -->

Lognormal random numbers with the parameters of the logarithms: `lognrnd(mu, sigma, ...size)`.

## Details

- `mu` and `sigma` are the mean and standard deviation of the natural logarithm of the draw.

## Examples

### Basic Examples

```ts
rng('default');
lognrnd(0, 1); // => 2.4484096418196604
```

## See Also

[`lognfit`](../../matlab-fitting/b-w/lognfit.md) fits the parameters; [`normrnd`](normrnd.md) is the plain form.
