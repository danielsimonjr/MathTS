# gevinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
gevinv(p: NumericArg, ...params: NumericArg[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md)
<!-- END GENERATED -->

Generalized extreme value quantile: `gevinv(p, k, sigma, mu)`.

## Details

- The defaults `k = 0`, `sigma = 1`, `mu = 0` give the Gumbel law. With negative shape `k` the upper endpoint is finite and equals `mu - sigma / k`.

## Examples

### Basic Examples

```ts
gevinv(0.5, 0, 1, 0); // => 0.36651292058166435
```

## See Also

[`gevstat`](gevstat.md) gives the moments.
