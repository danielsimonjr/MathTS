# gevstat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
gevstat(...params: NumericArg[]) => FamilyStatistics
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md)
<!-- END GENERATED -->

Mean and variance of the generalized extreme value law: `gevstat(k, sigma, mu)`.

## Details

- `gevstat(k, sigma, mu)` returns `{ mean, variance }`; for the Gumbel case `k = 0` the mean is the Euler-Mascheroni constant.

## Examples

### Basic Examples

```ts
gevstat(0, 1, 0).mean; // => 0.5772156649015329
```

## See Also

{gevrnd@named-distributions} draws.
