# extendedKalmanFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/recursive-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/recursive-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
extendedKalmanFilter(stateTransitionFcn: FilterFunction, measurementFcn: FilterFunction, initialState: ControlVectorInput, options: ExtendedKalmanFilterOptions = {}): ExtendedKalmanFilter
```

**See Also:** [`particleFilter`](../p-r/particleFilter.md) · [`unscentedKalmanFilter`](../t-z/unscentedKalmanFilter.md)
<!-- END GENERATED -->

Extended Kalman filter object.

## Details

- Call `predict()` for the time update and `correct(y)` for the measurement update; both return `{ state, covariance }` and update the object.
- `residual(y)` returns the innovation, which is the measurement minus its prediction.
- The state-transition and measurement functions take the state, or the state and a noise vector, followed by any extra arguments.
- `options` sets the noise covariances, the Jacobians and the noise structure.

## Examples

### Basic Examples

```ts
const kf = extendedKalmanFilter(
  (x) => [0.9 * x[0]],
  (x) => [x[0]],
  [1]
);
kf.predict().state; // => [0.9]
```

## See Also

[`unscentedKalmanFilter`](../t-z/unscentedKalmanFilter.md), [`particleFilter`](../p-r/particleFilter.md), [`kalman`](../i-k/kalman.md).
