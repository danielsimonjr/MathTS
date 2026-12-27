# logNormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/log-normal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/log-normal.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logNormalDist(mu?: f64, sigma?: f64): Distribution
```

<!-- END GENERATED -->

Log-normal distribution: `exp(Y)` for a normal `Y` with mean `mu` and standard deviation `sigma`.

## Details

- The log standard deviation `sigma` must be positive.
- The mean is `exp(mu + sigma^2/2)` and the variance is `expm1(sigma^2) exp(2 mu + sigma^2)`.
- The median is `exp(mu)` and the mode is `exp(mu - sigma^2)`.

## Examples

### Basic Examples

```ts
logNormalDist(0, 1).mean; // => 1.6487212707001282
logNormalDist(0, 1).median(); // => 1
logNormalDist(0, 1).pdf(1); // => 0.3989422804014327
```

### Scope

```ts
logNormalDist(0, 1).variance; // => 4.670774270471604
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`logLogisticDist`](../k-l/logLogisticDist.md), [`logLaplaceDist`](../k-l/logLaplaceDist.md), and [`gibratDist`](../g/gibratDist.md).
