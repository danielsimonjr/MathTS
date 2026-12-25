# gpstat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
gpstat(...params: NumericArg[]) => FamilyStatistics
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md)
<!-- END GENERATED -->

Mean and variance of the generalized Pareto law: `gpstat(k, sigma, theta)`.

## Details

- `gpstat(k, sigma, theta)` returns `{ mean, variance }`; the moments exist only where the tail index allows them.

## Examples

### Basic Examples

```ts
gpstat(0, 2, 0).mean; // => 2
```

## See Also

{gpcdf@named-distributions} is the distribution function.
