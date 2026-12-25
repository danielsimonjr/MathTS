# lqgRegulator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/named-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/named-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
lqgRegulator(sys: LtiModelInput, noise: NoiseCovariances, weights: RegulatorWeights, options: Omit<RegulatorOptions, 'known'> = {}): LqgRegulatorDesign
```

**See Also:** [`discreteLQEstimatorGains`](../d/discreteLQEstimatorGains.md) · [`discreteLQRegulatorGains`](../d/discreteLQRegulatorGains.md) · [`estimatorGains`](../e-h/estimatorGains.md) · [`estimatorRegulator`](../e-h/estimatorRegulator.md) · [`fullInformationOutputRegulator`](../e-h/fullInformationOutputRegulator.md) · [`lqEstimatorGains`](lqEstimatorGains.md) · [`lqOutputRegulatorGains`](lqOutputRegulatorGains.md) · [`stateOutputEstimator`](../s-1/stateOutputEstimator.md)
<!-- END GENERATED -->

Linear-quadratic-Gaussian regulator.

## Details

- The plant inputs hold the controls `u` and the process noise `w`; by default the last `size(W)` inputs are noise, and `options.controls` selects others.
- `noise` holds `[W, V]` or `[W, V, H]`, and `weights` holds `[Q, R]` or `[Q, R, P]`.
- The regulator combines the optimal estimator with the optimal state feedback, `u = -K xhat`, using the one-step prediction in discrete time.
- Returns the regulator together with its gains and the closed loop.

## Examples

### Basic Examples

```ts
const r = lqgRegulator(ss([[1]], [[1, 1]], [[1]], [[0, 0]]), [[[1]], [[1]]], [[[1]], [[1]]]);
Object.keys(r).sort(); // => ["closedLoopPoles","closedLoopSystem","estimatorGains","regulator","regulatorGains"]
```

## See Also

[`lqg`](lqg.md), [`kalman`](../i-k/kalman.md), [`reg`](../p-r/reg.md).
