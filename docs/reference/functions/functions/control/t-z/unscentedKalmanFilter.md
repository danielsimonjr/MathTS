# unscentedKalmanFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/recursive-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/recursive-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
unscentedKalmanFilter(stateTransitionFcn: FilterFunction, measurementFcn: FilterFunction, initialState: ControlVectorInput, options: UnscentedKalmanFilterOptions = {}): UnscentedKalmanFilter
```

**See Also:** [`extendedKalmanFilter`](../e-h/extendedKalmanFilter.md) · [`particleFilter`](../p-r/particleFilter.md)
<!-- END GENERATED -->

Unscented Kalman filter object.

## Details

- The interface matches [`extendedKalmanFilter`](../e-h/extendedKalmanFilter.md), and no Jacobian is needed.
- `2n + 1` sigma points are drawn again from the predicted estimate before each correction.
- `options` sets the noise covariances, `alpha`, `beta`, `kappa` and the noise structure.
- `predict()` and `correct(y)` return `{ state, covariance }` and update the object.

## Examples

### Basic Examples

```ts
const kf = unscentedKalmanFilter(
  (x) => [Math.sin(x[0])],
  (x) => [x[0]],
  [1]
);
kf.predict().state.length; // => 1
```

## See Also

[`extendedKalmanFilter`](../e-h/extendedKalmanFilter.md), [`particleFilter`](../p-r/particleFilter.md), [`kalman`](../i-k/kalman.md).
