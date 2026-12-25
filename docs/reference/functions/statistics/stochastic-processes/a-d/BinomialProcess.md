# BinomialProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
BinomialProcess(p: number): BinomialProcessSpec
```

**See Also:** [`BernoulliProcess`](BernoulliProcess.md) · [`BrownianBridgeProcess`](BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](DiscreteMarkovProcess.md) · [`FractionalBrownianMotionProcess`](../e-h/FractionalBrownianMotionProcess.md)
<!-- END GENERATED -->

Spec object of a cumulative binomial counting process.

## Details

- `BinomialProcess(p)` builds the discrete-time process `X_t` that adds one Bernoulli(`p`) trial of value `1`/`0` at every step, starting from `0`.
- `mean(t) = t * p`, `variance(t) = t * p * (1 - p)`, and `covariance(s, t) = min(s, t) * p * (1 - p)`.

## Examples

### Basic Examples

```ts
const p = BinomialProcess(0.3);
[p.mean(5), p.variance(5)]; // => [1.5, 1.05]
```

## See Also

[`PoissonProcess`](../i-p/PoissonProcess.md) is the continuous-time counting process.
