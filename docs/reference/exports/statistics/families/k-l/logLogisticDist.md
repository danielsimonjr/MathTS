# logLogisticDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/logistic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/logistic.ts)

**Surfaces:** functions export

**Usage**

```ts
logLogisticDist(shape: f64, scale?: f64): Distribution
```

**See Also:** [`logisticDist`](logisticDist.md)
<!-- END GENERATED -->

Log-logistic (Fisk) distribution.

## Details

- The shape and scale must be finite and positive; the scale is the median.
- The CDF is `1/(1 + (x/scale)^(-shape))` for `x > 0`.
- The mean is infinite for `shape <= 1` and the variance for `shape <= 2`.

## Examples

### Basic Examples

```ts
logLogisticDist(2, 3).median(); // => 3
logLogisticDist(2, 3).mean; // => 4.71238898038469
```

## See Also

[`logisticDist`](../k-l/logisticDist.md), [`logNormalDist`](../k-l/logNormalDist.md), [`lomaxDist`](../k-l/lomaxDist.md), and [`burrDist`](../a-b/burrDist.md).
