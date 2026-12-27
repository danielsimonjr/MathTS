# OrnsteinUhlenbeckProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
OrnsteinUhlenbeckProcess(mu: number, sigma: number, theta: number, x0?: number): OrnsteinUhlenbeckProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of an Ornstein-Uhlenbeck mean-reverting Gaussian process.

## Details

- `OrnsteinUhlenbeckProcess(mu, sigma, theta, x0?)` builds `dX_t = theta * (mu - X_t) dt + sigma * dW_t` with long-term mean `mu`, volatility `sigma` and speed `theta` (all finite, positive for the last two; Wolfram argument order).
- Without `x0` the process starts in its stationary distribution (`isStationary` is `true`, variance `sigma^2 / (2 * theta)`, covariance Gaussian in the time gap); with `x0` the mean and variance depend on `t` and the covariance is damped accordingly.
- The spec also exposes `spectralDensity(omega) = sigma^2 / (2 * pi * (theta^2 + omega^2))`.

## Examples

### Basic Examples

```ts
const p = OrnsteinUhlenbeckProcess(0, 1, 2);
[p.variance(), p.covariance(3, 1)]; // => [0.25, 0.004578909722183545]
```

## See Also

[`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) is the square-root diffusion variant.
