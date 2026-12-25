# estim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/regulators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/regulators.ts)

**Surfaces:** functions export

**Usage**

```ts
estim(sys: LtiModelInput, L: ControlMatrixInput, options: EstimatorOptions = {}): StateSpaceModel
```

**See Also:** [`kalman`](../i-k/kalman.md) · [`kalmd`](../i-k/kalmd.md) · [`lqg`](../l-m/lqg.md) · [`lqgreg`](../l-m/lqgreg.md) · [`lqgtrack`](../l-m/lqgtrack.md) · [`lqi`](../l-m/lqi.md) · [`lqrd`](../l-m/lqrd.md) · [`lqry`](../l-m/lqry.md)
<!-- END GENERATED -->

State estimator for a given gain.

## Details

- The estimator is `xhat' = A xhat + B u + L (y - C xhat - D u)` with outputs `[yhat; xhat]`.
- The inputs are the known inputs, if any, followed by the measured outputs.
- In discrete time this is the delayed, one-step-prediction estimator.
- A first-order lag with gain `2` gives the estimator matrix `-3`.

## Examples

### Basic Examples

```ts
estim(ss([[-1]], [[1]], [[1]], [[0]]), [[2]]).A; // => [[-3]]
```

## See Also

[`stateOutputEstimator`](../s-1/stateOutputEstimator.md), [`kalman`](../i-k/kalman.md), [`estimatorGains`](estimatorGains.md).
