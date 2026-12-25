# WienerProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
WienerProcess(mu?: number, sigma?: number, x0?: number): WienerProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of a Wiener (Brownian motion) process.

## Details

- `WienerProcess(mu?, sigma?, x0?)` builds `dX_t = mu dt + sigma dW_t` with `X(0) = x0` (defaults `mu = 0`, `sigma = 1`, `x0 = 0`); `sigma` must be positive.
- `mean(t) = x0 + mu * t`, `variance(t) = sigma^2 * t`, and `covariance(s, t) = sigma^2 * min(s, t)`.

## Examples

### Basic Examples

```ts
const p = WienerProcess(0.5, 2, 1);
[p.mean(2), p.variance(2)]; // => [2, 8]
WienerProcess().covariance(3, 1.5); // => 1.5
```

## See Also

[`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) pins both ends, and [`GeometricBrownianMotionProcess`](../e-h/GeometricBrownianMotionProcess.md) multiplies the state.
