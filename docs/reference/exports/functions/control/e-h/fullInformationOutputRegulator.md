# fullInformationOutputRegulator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/named-gains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/named-gains.ts)

**Surfaces:** functions export

**Usage**

```ts
fullInformationOutputRegulator(plant: LtiModelInput, exosystem: ControlMatrixInput, spec: OutputRegulatorSpec, options: OutputRegulatorOptions = {}): OutputRegulatorResult
```

**See Also:** [`discreteLQEstimatorGains`](../d/discreteLQEstimatorGains.md) · [`discreteLQRegulatorGains`](../d/discreteLQRegulatorGains.md) · [`estimatorGains`](estimatorGains.md) · [`estimatorRegulator`](estimatorRegulator.md) · [`lqEstimatorGains`](../l-m/lqEstimatorGains.md) · [`lqOutputRegulatorGains`](../l-m/lqOutputRegulatorGains.md) · [`lqgRegulator`](../l-m/lqgRegulator.md) · [`stateOutputEstimator`](../s-1/stateOutputEstimator.md)
<!-- END GENERATED -->

Full-information output regulator for a plant driven by an exosystem.

## Details

- The plant is `x' = A x + B u + P w` with the error `e = C x + D u + Q w`, and its inputs are `[u; w]`.
- The exosystem matrix `S` drives `w`, and the law `u = -K x + L w` keeps `A - B K` stable and drives `e` to zero.
- `Pi` and `Gamma` solve the Francis equations `Pi S = A Pi + B Gamma + P` and `0 = C Pi + D Gamma + Q`.
- `spec` gives the poles, the weights `[Q, R]` or the gain `K`, and `options` selects the controls.
- Returns `{ K, L, Pi, Gamma, poles }`.

## Examples

### Basic Examples

```ts
fullInformationOutputRegulator(ss([[-1]], [[1, 0]], [[1]], [[0, -1]]), [[0]], { poles: [-3] }).K; // => [[2]]
```

## See Also

[`lqgRegulator`](../l-m/lqgRegulator.md), [`lqi`](../l-m/lqi.md), [`place`](../p-r/place.md).
