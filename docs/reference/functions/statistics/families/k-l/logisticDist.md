# logisticDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/logistic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/logistic.ts)

**Surfaces:** functions export

**Usage**

```ts
logisticDist(mu?: f64, s?: f64): Distribution
```

**See Also:** [`logLogisticDist`](logLogisticDist.md)
<!-- END GENERATED -->

Logistic distribution with location `mu` and scale `s`.

## Details

- The location `mu` must be finite and the scale `s` a finite positive number.
- The CDF is the sigmoid `1/(1 + exp(-(x - mu)/s))`.
- The variance is `pi^2 s^2/3` and the excess kurtosis is `1.2`.

## Examples

### Basic Examples

```ts
logisticDist(0, 1).quantile(0.9); // => 2.1972245773362196
logisticDist(0, 1).cdf(0); // => 0.5
logisticDist(0, 1).variance; // => 3.289868133696453
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`laplaceDist`](../k-l/laplaceDist.md), [`logLogisticDist`](../k-l/logLogisticDist.md), and [`hyperbolicSecantDist`](../h-j/hyperbolicSecantDist.md).
