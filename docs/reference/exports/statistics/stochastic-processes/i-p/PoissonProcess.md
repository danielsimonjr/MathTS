# PoissonProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
PoissonProcess(mu: number): PoissonProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of a homogeneous Poisson counting process.

## Details

- `PoissonProcess(mu)` builds the continuous-time counting process with rate `mu > 0`.
- `mean(t) = variance(t) = mu * t`, and `covariance(s, t) = mu * min(s, t)` (independent increments).

## Examples

### Basic Examples

```ts
const p = PoissonProcess(2);
[p.mean(3), p.variance(3)]; // => [6, 6]
```

## See Also

[`InhomogeneousPoissonProcess`](InhomogeneousPoissonProcess.md) varies the rate, and [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) adds sized jumps.
