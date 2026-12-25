# gevrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
gevrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md)
<!-- END GENERATED -->

Generalized extreme value random numbers: `gevrnd(k, sigma, mu, ...size)`.

## Details

- `k` is the shape, `sigma` the scale and `mu` the location (defaults 0, 1, 0).

## Examples

### Basic Examples

```ts
rng('default');
gevrnd(0, 1, 0); // => 1.585202680879849
```

## See Also

[`gevfit`](../../matlab-fitting/b-w/gevfit.md) fits the parameters; [`gevinv`](gevinv.md) is the quantile.
