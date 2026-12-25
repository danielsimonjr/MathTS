# CoxIngersollRossProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
CoxIngersollRossProcess(mu: number, sigma: number, theta: number, x0?: number): CoxIngersollRossProcessSpec
```

**See Also:** [`BernoulliProcess`](BernoulliProcess.md) · [`BinomialProcess`](BinomialProcess.md) · [`BrownianBridgeProcess`](BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](ContinuousMarkovProcess.md) · [`DiscreteMarkovProcess`](DiscreteMarkovProcess.md) · [`FractionalBrownianMotionProcess`](../e-h/FractionalBrownianMotionProcess.md)
<!-- END GENERATED -->

Spec object of a Cox-Ingersoll-Ross mean-reverting square-root diffusion.

## Details

- `CoxIngersollRossProcess(mu, sigma, theta, x0?)` builds `dX_t = theta * (mu - X_t) dt + sigma * sqrt(X_t) dW_t` with long-term mean `mu > 0`, volatility `sigma > 0` and speed `theta > 0` (Wolfram argument order).
- Without `x0` the process starts in its stationary distribution (`isStationary` is `true` and the moments are the stationary ones: mean `mu`, variance `mu * sigma^2 / (2 * theta)`); with `x0 >= 0` both moment functions depend on `t`.
- The spec exposes `fellerCondition` (`2 * theta * mu >= sigma^2`, the non-negativity guarantee) and the moment functions.

## Examples

### Basic Examples

```ts
const p = CoxIngersollRossProcess(1, 1, 2);
[p.variance(), p.fellerCondition]; // => [0.25, true]
```

## See Also

[`OrnsteinUhlenbeckProcess`](../i-p/OrnsteinUhlenbeckProcess.md) is the Gaussian mean-reversion model.
