# elasticNet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regularized-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regularized-regression.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
elasticNet(XInput: NativeMatrixInput<number[][]>, response: ScientificVector, alpha: number, l1Ratio: number, opts?: CoordinateDescentOptions): RegularizedRegressionResult
```

**See Also:** [`lasso`](../l/lasso.md) · [`lassoglm`](../l/lassoglm.md) · [`ridge`](../p-r/ridge.md)
<!-- END GENERATED -->

Elastic-net regression: mixed L1 and L2 penalties.

## Details

- `elasticNet(X, y, alpha, l1Ratio, opts?)` combines the penalties `alpha * l1Ratio` (L1) and `alpha * (1 - l1Ratio)` (L2) in cyclic coordinate descent: `l1Ratio = 1` is pure lasso, `l1Ratio = 0` pure ridge, and values between interpolate.
- The result is `{ coefficients, intercept }`; `opts` follows `CoordinateDescentOptions`.

## Examples

### Basic Examples

```ts
const r = elasticNet([[1], [2], [3], [4]], [2, 3.9, 6, 8.2], 0.1, 0.5);
[Math.round(r.coefficients[0] * 1e12) / 1e12, Math.round(r.intercept * 1e12) / 1e12];
// => [2.033402133444, -0.0585053336111]
```

## See Also

[`lasso`](../l/lasso.md) and [`ridge`](../p-r/ridge.md) are the pure-penalty cases.
