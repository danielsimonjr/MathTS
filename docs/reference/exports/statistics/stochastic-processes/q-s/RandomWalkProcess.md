# RandomWalkProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
RandomWalkProcess(p?: number, q?: number): RandomWalkProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of a discrete-time random walk.

## Details

- `RandomWalkProcess(p)` steps `+1` with probability `p` and `-1` with probability `1 - p`; `RandomWalkProcess(p, q)` adds a stay probability `1 - p - q` (so `p + q <= 1`).
- `mean(t) = t * (p - q)`, `variance(t) = t * (p + q) - (p - q)^2 / (p + q) * t` per step (the code computes `t * (p + q - (p - q)^2)` over the stepping mass), and the covariance uses `min(s, t)`.

## Examples

### Basic Examples

```ts
const p = RandomWalkProcess(0.6);
[p.mean(10), p.variance(10)]; // => [2, 9.6]
```

## See Also

[`BinomialProcess`](../a-d/BinomialProcess.md) counts successes, and [`WeakStationarity`](../t-w/WeakStationarity.md) reports `false` for a walk.
