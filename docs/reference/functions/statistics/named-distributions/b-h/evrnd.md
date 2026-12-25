# evrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
evrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md) · [`geocdf`](geocdf.md)
<!-- END GENERATED -->

Type I (minimum) extreme value random numbers: `evrnd(mu, sigma, ...size)`.

## Details

- `mu` is the location and `sigma` the scale of the law of minima.

## Examples

### Basic Examples

```ts
rng('default');
evrnd(0, 1); // => -1.585202680879849
```

## See Also

[`evfit`](../../matlab-fitting/b-w/evfit.md) fits the parameters; [`exprnd`](exprnd.md) is the exponential mirror.
