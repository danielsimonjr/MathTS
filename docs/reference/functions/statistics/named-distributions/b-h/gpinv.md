# gpinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
gpinv(p: NumericArg, ...params: NumericArg[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md)
<!-- END GENERATED -->

Generalized Pareto quantile: `gpinv(p, k, sigma, theta)`.

## Details

- The threshold `theta` defaults to 0. For shape `k = 0`, the quantile is `theta - sigma * log(1 - p)`. The scale `sigma` must be positive.

## Examples

### Basic Examples

```ts
gpinv(0.5, 0, 2, 0); // => 1.3862943611198906
```

## See Also

[`gpcdf`](gpcdf.md) is the forward form.
