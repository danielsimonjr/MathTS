# CompoundPoissonProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
CompoundPoissonProcess(lambda: number, jumpDist: DistLike): CompoundPoissonProcessSpec
```

**See Also:** [`BernoulliProcess`](BernoulliProcess.md) · [`BinomialProcess`](BinomialProcess.md) · [`BrownianBridgeProcess`](BrownianBridgeProcess.md) · [`CompoundRenewalProcess`](CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](DiscreteMarkovProcess.md) · [`FractionalBrownianMotionProcess`](../e-h/FractionalBrownianMotionProcess.md)
<!-- END GENERATED -->

Spec object of a compound Poisson process.

## Details

- `CompoundPoissonProcess(lambda, jumpDist)` builds `X(t) = sum_{i <= N(t)} Y_i` where `N(t)` is Poisson of rate `lambda > 0` and the jumps `Y_i` are i.i.d. `jumpDist` (a distribution object with `mean` and `variance`).
- `mean(t) = lambda * t * E[Y]`, `variance(t) = lambda * t * E[Y^2]`, and `covariance(s, t) = lambda * min(s, t) * E[Y^2]`.

## Examples

### Basic Examples

```ts
const p = CompoundPoissonProcess(2, normalDist(0, 1));
[p.mean(2), p.variance(2)]; // => [0, 4]
```

## See Also

[`PoissonProcess`](../i-p/PoissonProcess.md) has unit jumps, and [`CompoundRenewalProcess`](CompoundRenewalProcess.md) generalizes the arrivals.
