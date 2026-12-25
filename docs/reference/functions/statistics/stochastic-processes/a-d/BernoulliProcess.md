# BernoulliProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
BernoulliProcess(p: number): BernoulliProcessSpec
```

**See Also:** [`BinomialProcess`](BinomialProcess.md) · [`BrownianBridgeProcess`](BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](DiscreteMarkovProcess.md) · [`FractionalBrownianMotionProcess`](../e-h/FractionalBrownianMotionProcess.md)
<!-- END GENERATED -->

Spec object of an i.i.d. Bernoulli process.

## Details

- `BernoulliProcess(p)` builds the discrete-time process of independent Bernoulli trials on the values `0`/`1` with success probability `p` (`0 <= p <= 1`).
- The spec is stationary: `mean()` is `p`, `variance()` is `p * (1 - p)`, and `covariance(s, t)` is the variance at equal steps and `0` otherwise.

## Examples

### Basic Examples

```ts
const p = BernoulliProcess(0.3);
[p.mean(), p.variance(), p.isStationary]; // => [0.3, 0.21, true]
```

## See Also

[`BinomialProcess`](../a-d/BinomialProcess.md) accumulates the trials over time, and [`WeakStationarity`](../t-w/WeakStationarity.md) reports `true` for this process.
