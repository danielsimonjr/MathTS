# InhomogeneousPoissonProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
InhomogeneousPoissonProcess(lambdaFn: (t: number) => number, t0?: number): InhomogeneousPoissonProcessSpec
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Spec object of an inhomogeneous Poisson counting process.

## Details

- `InhomogeneousPoissonProcess(lambdaFn, t0?)` builds the counting process whose intensity is `lambdaFn(t)` (a non-negative finite function), integrated from the start time `t0` (default `0`) by Gauss-Legendre quadrature.
- The spec exposes `cumulativeIntensity(t)` and the moment functions: `mean(t0, t)` is the cumulative intensity up to `t`, `variance(t0, t)` the same value, and the covariance uses the shared minimum time.
- An intensity outside `[0, Infinity)` at any evaluation point throws `RangeError`.

## Examples

### Basic Examples

```ts
const p = InhomogeneousPoissonProcess((t) => 1 + t);
[p.mean(0, 2), p.mean(1, 3)]; // => [0, 1.5]
```

## See Also

[`PoissonProcess`](../i-p/PoissonProcess.md) is the constant-rate case.
