# GeometricBrownianMotionProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
GeometricBrownianMotionProcess(mu: number, sigma: number, x0?: number): GeometricBrownianMotionProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of a geometric Brownian motion process.

## Details

- `GeometricBrownianMotionProcess(mu, sigma, x0?)` builds `dX_t = mu * X_t dt + sigma * X_t dW_t` from the positive start `x0` (default `1`).
- `mean(t) = x0 * exp(mu * t)` and `variance(t) = x0^2 * exp(2 * mu * t) * (exp(sigma^2 * t) - 1)`, with matching covariance.

## Examples

### Basic Examples

```ts
const p = GeometricBrownianMotionProcess(0.1, 0.2, 100);
[p.mean(2), p.variance(2)]; // => [122.14027581601698, 1242.4970455162309]
```

## See Also

[`WienerProcess`](../t-w/WienerProcess.md) is the underlying motion, and [`ItoProcess`](../i-p/ItoProcess.md) states the SDE directly.
