# kalmd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/regulators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/regulators.ts)

**Surfaces:** functions export

**Usage**

```ts
kalmd(sys: LtiModelInput, Qn: WeightMatrixInput, Rn: WeightMatrixInput, Ts: number, options: Omit<KalmanOptions, 'sensors'> = {}): KalmanDesignResult
```

**See Also:** [`estim`](../e-h/estim.md) · [`kalman`](kalman.md) · [`lqg`](../l-m/lqg.md) · [`lqgreg`](../l-m/lqgreg.md) · [`lqgtrack`](../l-m/lqgtrack.md) · [`lqi`](../l-m/lqi.md) · [`lqrd`](../l-m/lqrd.md) · [`lqry`](../l-m/lqry.md)
<!-- END GENERATED -->

Discrete Kalman estimator for a continuous plant.

## Details

- The plant and its process noise are discretized with sample time `Ts`, using a zero-order hold on `u` and Van Loan's integral for the noise.
- The sampled measurement noise has covariance `Rn / Ts`.
- Returns `{ kest, L, P, Mx, Z, My }`, and the estimator carries the sample time.
- The plant must have no feedthrough from the noise input to the output.

## Examples

### Basic Examples

```ts
const p = ss([[-1]], [[1, 1]], [[1]], [[0, 0]]);
kalmd(p, [[1]], [[1]], 0.1).kest.dt; // => 0.1
```

## See Also

[`kalman`](kalman.md), [`discreteLQEstimatorGains`](../d/discreteLQEstimatorGains.md), [`c2d`](../a-c/c2d.md).
