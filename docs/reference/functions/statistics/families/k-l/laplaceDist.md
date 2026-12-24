# laplaceDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/laplace.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/laplace.ts)

**Surfaces:** functions export

**Usage**

```ts
laplaceDist(mu?: f64, b?: f64): Distribution
```

<!-- END GENERATED -->

Laplace (double exponential) distribution with location `mu` and scale `b`.

## Details

- The location `mu` must be finite and the scale `b` a finite positive number.
- The density is `exp(-|x - mu|/b)/(2b)`.
- The variance is `2b^2`, the skewness `0`, and the excess kurtosis `3`.

## Examples

### Basic Examples

```ts
laplaceDist(1, 2).variance; // => 8
laplaceDist(1, 2).mean; // => 1
laplaceDist(1, 2).pdf(1); // => 0.25
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`logisticDist`](../k-l/logisticDist.md), [`asymmetricLaplaceDist`](../a-b/asymmetricLaplaceDist.md), and [`logLaplaceDist`](../k-l/logLaplaceDist.md).
