# discreteLQEstimatorGains

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/named-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/named-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
discreteLQEstimatorGains(sys: LtiModelInput, noise: readonly [WeightMatrixInput, WeightMatrixInput], Ts: number, options: Omit<LqEstimatorOptions, 'sensors'> = {}): number[][]
```

**See Also:** [`discreteLQRegulatorGains`](discreteLQRegulatorGains.md) · [`estimatorGains`](../e-h/estimatorGains.md) · [`estimatorRegulator`](../e-h/estimatorRegulator.md) · [`fullInformationOutputRegulator`](../e-h/fullInformationOutputRegulator.md) · [`lqEstimatorGains`](../l-m/lqEstimatorGains.md) · [`lqOutputRegulatorGains`](../l-m/lqOutputRegulatorGains.md) · [`lqgRegulator`](../l-m/lqgRegulator.md) · [`stateOutputEstimator`](../s-1/stateOutputEstimator.md)
<!-- END GENERATED -->

Estimator gain of the sampled system, for continuous noise.

## Details

- The plant is continuous and its inputs are the controls `u` and the noise `w`.
- `noise` holds the intensities `[W, V]` of the two continuous signals.
- `Ts` is the sampling period, and `options` selects the measured outputs, the known inputs and the method.
- Returns an `n` by `p` gain, here about `0.0367` for a first-order lag sampled at `0.1` s.

## Examples

### Basic Examples

```ts
const p = ss([[-1]], [[1]], [[1]], [[0]]);
Math.round(discreteLQEstimatorGains(p, [[[1]], [[1]]], 0.1)[0][0] * 1e4) / 1e4; // => 0.0367
```

## See Also

[`lqEstimatorGains`](../l-m/lqEstimatorGains.md), [`kalmd`](../i-k/kalmd.md), [`discreteLQRegulatorGains`](discreteLQRegulatorGains.md).
