# stateOutputEstimator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/named-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/named-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
stateOutputEstimator(sys: LtiModelInput, L: ControlMatrixInput, options: EstimatorOptions = {}): StateSpaceModel
```

**See Also:** [`discreteLQEstimatorGains`](../d/discreteLQEstimatorGains.md) · [`discreteLQRegulatorGains`](../d/discreteLQRegulatorGains.md) · [`estimatorGains`](../e-h/estimatorGains.md) · [`estimatorRegulator`](../e-h/estimatorRegulator.md) · [`fullInformationOutputRegulator`](../e-h/fullInformationOutputRegulator.md) · [`lqEstimatorGains`](../l-m/lqEstimatorGains.md) · [`lqOutputRegulatorGains`](../l-m/lqOutputRegulatorGains.md) · [`lqgRegulator`](../l-m/lqgRegulator.md)
<!-- END GENERATED -->

Estimator of the outputs and the states for a given gain.

## Details

- Every input counts as known unless `options.known` says otherwise, so the estimator inputs are `[u; y]` and its outputs `[yhat; xhat]`.
- `L` is the estimator gain, with one column per measured output.
- [`estim`](../e-h/estim.md) treats the noise inputs differently.
- A first-order lag with gain `2` gives an estimator with two inputs.

## Examples

### Basic Examples

```ts
stateOutputEstimator(ss([[-1]], [[1]], [[1]], [[0]]), [[2]]).inputs; // => 2
```

## See Also

[`estim`](../e-h/estim.md), [`estimatorRegulator`](../e-h/estimatorRegulator.md), [`kalman`](../i-k/kalman.md).
