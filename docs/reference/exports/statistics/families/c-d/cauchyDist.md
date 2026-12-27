# cauchyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/symmetric-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/symmetric-families.ts)

**Surfaces:** functions export

**Usage**

```ts
cauchyDist(x0?: number, gamma?: number): Distribution
```

**See Also:** [`halfNormalDist`](../h-j/halfNormalDist.md)
<!-- END GENERATED -->

Cauchy (Lorentz) distribution with location `x0` and scale `gamma`.

## Details

- The location `x0` is the median and mode; the scale `gamma` is the half width at half maximum.
- The density is `1/(pi gamma (1 + ((x-x0)/gamma)^2))`.
- The mean, variance, skewness and kurtosis do not exist and are `NaN`.

## Examples

### Basic Examples

```ts
cauchyDist(0, 1).quantile(0.75); // => 1
cauchyDist(0, 1).pdf(0); // => 0.3183098861837907
cauchyDist(0, 1).mean; // => NaN
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`tDist`](../t-v/tDist.md), [`stableDist`](../s/stableDist.md), and [`skewCauchyDist`](../s/skewCauchyDist.md).
