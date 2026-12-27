# withLocScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/family-core/distribution-builder.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/family-core/distribution-builder.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
withLocScale(dist: Distribution, loc?: f64, scale?: f64): Distribution
```

<!-- END GENERATED -->

Location-scale transform `loc + scale * X` of a distribution.

## Details

- `dist` is the base distribution; `loc` (default 0) finite and `scale` (default 1) a finite positive number.
- It preserves tail accuracy in `sf`, `logsf`, `isf`, `ilogcdf`, `ilogccdf` and transforms moments, cumulants, entropy and samplers analytically.

## Examples

### Basic Examples

```ts
withLocScale(normalDist(0, 1), 5, 2).mean; // => 5
withLocScale(normalDist(0, 1), 5, 2).variance; // => 4
```

## See Also

[`transformedDist`](../t-v/transformedDist.md), [`quantityDist`](../p-q/quantityDist.md), [`normalDist`](../n-o/normalDist.md), and [`orderDist`](../n-o/orderDist.md).
