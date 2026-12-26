# gppdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
gppdf(x: NumericArg, ...params: NumericArg[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md)
<!-- END GENERATED -->

Generalized Pareto density: `gppdf(x, k, sigma, theta)`.

## Details

- The density is zero below the threshold `theta`. Negative shape `k` also gives a finite upper endpoint at `theta - sigma / k`. The scale `sigma` must be positive.

## Examples

### Basic Examples

```ts
gppdf(1, 0, 2, 0); // => 0.3032653298563167
```

## See Also

[`gpfit`](../../matlab-fitting/b-w/gpfit.md) fits the parameters.
