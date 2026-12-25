# kalmanEstimator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/design.ts)

**Surfaces:** functions export

**Usage**

```ts
kalmanEstimator(sysOrA: LtiModelInput | ControlMatrixInput, qOrC: WeightMatrixInput | ControlMatrixInput, rOrQ: WeightMatrixInput, nOrR?: WeightMatrixInput, gOrDt?: ControlMatrixInput | number): KalmanEstimatorResult
```

**See Also:** [`dlqr`](../d/dlqr.md) · [`lqr`](../l-m/lqr.md) · [`place`](../p-r/place.md) · [`placePoles`](../p-r/placePoles.md) · [`place_poles`](../p-r/place_poles.md) · [`stateFeedbackGains`](../s-1/stateFeedbackGains.md)
<!-- END GENERATED -->

Steady-state Kalman state estimator.

## Details

- `kalmanEstimator(sys, Q, R, N?, G?)` takes the noise covariances of a model, with `G` as the process-noise input matrix and `N` as the cross covariance.
- `kalmanEstimator(A, C, Q, R, dt?)` uses the autonomous form, where `B` and `D` are zero and `G` is the identity.
- Returns `{ estimator, L, P, M?, poles }`: the estimator model, the gain, the steady-state covariance, and the poles of `A - L C`.
- The estimator model takes `[u; y]` and outputs `[yhat; xhat]`.

## Examples

### Basic Examples

```ts
const sys = ss(
  [
    [0, 1],
    [-2, -3],
  ],
  [[0], [1]],
  [[1, 0]],
  [[0]]
);
const r = kalmanEstimator(
  sys,
  [
    [1, 0],
    [0, 1],
  ],
  [[0.5]]
);
r.poles.length; // => 2
```

## See Also

[`lqr`](../l-m/lqr.md), [`icare`](icare.md), [`observabilityMatrix`](../n-o/observabilityMatrix.md), [`kalman`](../i-k/kalman.md).
