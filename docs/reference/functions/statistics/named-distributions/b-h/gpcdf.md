# gpcdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
gpcdf(x: NumericArg, ...params: (NumericArg | 'upper')[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md)
<!-- END GENERATED -->

Generalized Pareto distribution function: `gpcdf(x, k, sigma, theta)`, optionally `'upper'`.

## Details

- The threshold `theta` (default 0) is the lower endpoint. For shape `k = 0` the excess above the threshold has an exponential distribution with mean `sigma`.

## Examples

### Basic Examples

```ts
gpcdf(1, 0, 2, 0); // => 0.3934693402873666
```

## See Also

[`gpinv`](gpinv.md) inverts it; [`gpfit`](../../matlab-fitting/b-w/gpfit.md) fits the parameters.
