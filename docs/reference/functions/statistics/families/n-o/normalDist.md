# normalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/normal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/normal.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
normalDist(mu?: f64, sigma?: f64): Distribution
```

<!-- END GENERATED -->

Normal (Gaussian) distribution with mean `mu` and standard deviation `sigma`.

## Details

- The mean `mu` defaults to 0; the standard deviation `sigma` (default 1) must be positive.
- The variance is `sigma^2`; the skewness is 0 and the excess kurtosis 0.
- The median and mode equal `mu`.

## Examples

### Basic Examples

```ts
normalDist(0, 1).pdf(0); // => 0.3989422804014327
normalDist(0, 1).cdf(0); // => 0.5
normalDist(0, 1).mean; // => 0
```

### Applications

Assume fill weights are normal with mean 500 g and standard deviation 2 g. The probability of a package weighing between 498 g and 502 g is the difference of the two cumulative probabilities.

```ts
const fill = normalDist(500, 2);
fill.cdf(502) - fill.cdf(498); // => 0.6826894921370859
```

## See Also

[`logNormalDist`](../k-l/logNormalDist.md), [`halfNormalDist`](../h-j/halfNormalDist.md), [`truncatedNormalDist`](../t-v/truncatedNormalDist.md), and [`skewNormalDist`](../s/skewNormalDist.md).
