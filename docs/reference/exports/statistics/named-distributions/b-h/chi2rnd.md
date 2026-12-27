# chi2rnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
chi2rnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md) · [`geocdf`](geocdf.md)
<!-- END GENERATED -->

Chi-square random numbers for any real `nu > 0`: `chi2rnd(nu, ...size)`.

## Details

- Positive fractional degrees of freedom are allowed. For integer `nu` the law is that of the sum of squares of `nu` independent standard normal draws.

## Examples

### Basic Examples

```ts
rng('default');
chi2rnd(2); // => 2.4026208607389266
```

## See Also

[`chi2inv`](chi2inv.md) is the quantile; [`vartest`](../../matlab-inference/k-z/vartest.md) uses the law.
