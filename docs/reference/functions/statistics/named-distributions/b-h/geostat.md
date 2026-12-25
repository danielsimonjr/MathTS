# geostat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
geostat(...params: NumericArg[]) => FamilyStatistics
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md)
<!-- END GENERATED -->

Mean and variance of the geometric distribution (failures): `geostat(p)`.

## Details

- `geostat(p)` returns `{ mean, variance }`; the mean is `(1 - p) / p` for the failures convention.

## Examples

### Basic Examples

```ts
geostat(0.25).mean; // => 3
```

## See Also

{geocdf@named-distributions} is the distribution function.
