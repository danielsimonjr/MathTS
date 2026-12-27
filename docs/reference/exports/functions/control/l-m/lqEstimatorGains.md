# lqEstimatorGains

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/named-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/named-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
lqEstimatorGains(sys: LtiModelInput, noise: NoiseCovariances, options: LqEstimatorOptions = {}): number[][]
```

**See Also:** [`discreteLQEstimatorGains`](../d/discreteLQEstimatorGains.md) · [`discreteLQRegulatorGains`](../d/discreteLQRegulatorGains.md) · [`estimatorGains`](../e-h/estimatorGains.md) · [`estimatorRegulator`](../e-h/estimatorRegulator.md) · [`fullInformationOutputRegulator`](../e-h/fullInformationOutputRegulator.md) · [`lqOutputRegulatorGains`](lqOutputRegulatorGains.md) · [`lqgRegulator`](lqgRegulator.md) · [`stateOutputEstimator`](../s-1/stateOutputEstimator.md)
<!-- END GENERATED -->

Optimal estimator gain for a plant with process and measurement noise.

## Details

- The plant is `x' = A x + B u + G w` with the measurement `y = C x + D u + H w + v`.
- `noise` holds `[W, V]` or `[W, V, H]`, the covariances of `w` and `v` and their cross covariance.
- Every input counts as process noise unless `options.known` lists the deterministic ones, and `options.sensors` selects the measured outputs.
- Returns an `n` by `p` gain; for a first-order lag with unit covariances it is about `0.414214`.

## Examples

### Basic Examples

```ts
Math.round(lqEstimatorGains(ss([[-1]], [[1]], [[1]], [[0]]), [[[1]], [[1]]])[0][0] * 1e6) / 1e6; // => 0.414214
```

## See Also

[`kalman`](../i-k/kalman.md), [`estimatorGains`](../e-h/estimatorGains.md), [`discreteLQEstimatorGains`](../d/discreteLQEstimatorGains.md).
