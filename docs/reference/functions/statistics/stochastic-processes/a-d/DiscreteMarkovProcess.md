# DiscreteMarkovProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteMarkovProcess(init: number | readonly number[], transitionMatrix: readonly (readonly number[])[], stateValues?: readonly number[]): DiscreteMarkovProcessSpec
```

**See Also:** [`BernoulliProcess`](BernoulliProcess.md) · [`BinomialProcess`](BinomialProcess.md) · [`BrownianBridgeProcess`](BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](CoxIngersollRossProcess.md) · [`FractionalBrownianMotionProcess`](../e-h/FractionalBrownianMotionProcess.md)
<!-- END GENERATED -->

Spec object of a finite-state discrete-time Markov chain.

## Details

- `DiscreteMarkovProcess(init, transitionMatrix, stateValues?)` takes a row-stochastic `n x n` matrix `P`, a zero-based initial state index or probability vector, and optional state values (default `0..n-1`).
- The spec exposes `numStates`, `initialDistribution`, `transitionMatrix`, `stateValues`, `stateDistribution(step)`, `transitionProbabilityMatrix(step)` (the `step`-th matrix power) and the `mean`, `variance`, `covariance` moment functions over the steps.

## Examples

### Basic Examples

```ts
const p = DiscreteMarkovProcess(0, [
  [0.5, 0.5],
  [0.4, 0.6],
]);
p.stateValues; // => [0, 1]
p.stateDistribution(1); // => [0.5, 0.5]
p.transitionProbabilityMatrix(1); // => [[0.5, 0.5], [0.4, 0.6]]
```

### Scope

Assign outputs 10 and 20 to the states. After one step the probabilities are equal, so the expected output is 15. The initial state still uses index 0.

```ts
const machine = DiscreteMarkovProcess(
  0,
  [
    [0.5, 0.5],
    [0.4, 0.6],
  ],
  [10, 20]
);
machine.mean(0); // => 10
machine.mean(1); // => 15
```

## See Also

[`MarkovProcessProperties`](../i-p/MarkovProcessProperties.md) analyzes the chain, and [`HiddenMarkovProcess`](../e-h/HiddenMarkovProcess.md) hides the states behind emissions.
