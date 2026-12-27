# ContinuousMarkovProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
ContinuousMarkovProcess(init: number | readonly number[], generatorOrJumpMatrix: readonly (readonly number[])[], ratesOrStateValues?: readonly number[], stateValuesArg?: readonly number[]): ContinuousMarkovProcessSpec
```

**See Also:** [`BernoulliProcess`](BernoulliProcess.md) · [`BinomialProcess`](BinomialProcess.md) · [`BrownianBridgeProcess`](BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](CompoundRenewalProcess.md) · [`CoxIngersollRossProcess`](CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](DiscreteMarkovProcess.md) · [`FractionalBrownianMotionProcess`](../e-h/FractionalBrownianMotionProcess.md)
<!-- END GENERATED -->

Spec object of a finite-state continuous-time Markov chain.

## Details

- `ContinuousMarkovProcess(init, generatorOrJumpMatrix, ratesOrStateValues?, stateValuesArg?)` takes either a generator matrix `Q` (rows sum to `0`, off-diagonals are non-negative rates) or an embedded jump matrix plus an exit-rate vector `rates`; the four-argument form also names `stateValues`.
- `init` is a zero-based state index or an initial distribution vector of the length of the matrix.
- The spec exposes `numStates`, `initialDistribution`, `generatorMatrix`, `rateMatrix`, `stateValues` (default `0..n-1`), `stateDistribution(t)` (transition probabilities times the initial distribution), `mean(t)`, `variance(t)`, `covariance(s, t)` and `transitionProbabilityMatrix(t)`.

## Examples

### Basic Examples

```ts
const p = ContinuousMarkovProcess(
  0,
  [
    [-1, 1],
    [1, -1],
  ],
  [1, -1]
);
[p.generatorMatrix[0][1], p.stateValues[0]]; // => [1, 1]
```

### Scope

With no custom values the two states have the same values as their indices.

```ts
const chain = ContinuousMarkovProcess(1, [
  [-1, 1],
  [1, -1],
]);
chain.stateValues; // => [0, 1]
chain.mean(0); // => 1
```

## See Also

[`MarkovProcessProperties`](../i-p/MarkovProcessProperties.md) analyzes the chain, and [`DiscreteMarkovProcess`](DiscreteMarkovProcess.md) is the discrete-time counterpart.
