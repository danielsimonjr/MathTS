# MarkovProcessProperties

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/continuous-markov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/continuous-markov.ts)

**Surfaces:** functions export

**Usage**

```ts
MarkovProcessProperties(process: DiscreteMarkovProcessSpec | ContinuousMarkovProcessSpec): MarkovProcessPropertiesResult
MarkovProcessProperties(process: DiscreteMarkovProcessSpec | ContinuousMarkovProcessSpec, property: string): unknown
```

**See Also:** [`BernoulliProcess`](../a-d/BernoulliProcess.md) · [`BinomialProcess`](../a-d/BinomialProcess.md) · [`BrownianBridgeProcess`](../a-d/BrownianBridgeProcess.md) · [`CompoundPoissonProcess`](../a-d/CompoundPoissonProcess.md) · [`CompoundRenewalProcess`](../a-d/CompoundRenewalProcess.md) · [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md) · [`CoxIngersollRossProcess`](../a-d/CoxIngersollRossProcess.md) · [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md)
<!-- END GENERATED -->

Structural and quantitative properties of a Markov chain.

## Details

- `MarkovProcessProperties(process)` (or with a property name) analyzes a [`DiscreteMarkovProcess`](../a-d/DiscreteMarkovProcess.md) or [`ContinuousMarkovProcess`](../a-d/ContinuousMarkovProcess.md).
- The full result reports `numStates`, the communicating and recurrent classes, `transientStates`, `absorbingStates`, `irreducible`, `aperiodic`, `ergodic`, per-class `periods`, the extremal `stationaryDistributions` and their average `stationaryDistribution`, and, when transient states exist, the `fundamentalMatrix`, `absorptionProbabilities`, `meanAbsorptionTimes` and `meanRecurrenceTimes`; `meanFirstPassageTimes` is computed for irreducible chains.
- Discrete and continuous chains are handled uniformly (generator rows with non-zero off-diagonal rates play the role of transition probabilities).
- `MarkovProcessProperties(process, 'meanAbsorptionTimes')` reads a single entry by name (camelCase or Wolfram PascalCase are both accepted).

## Examples

### Basic Examples

```ts
const p = DiscreteMarkovProcess(0, [
  [1, 0],
  [0.5, 0.5],
]);
MarkovProcessProperties(p).absorbingStates; // => [0]
MarkovProcessProperties(p).meanAbsorptionTimes; // => [2]
```

## See Also

[`QueueProperties`](../q-s/QueueProperties.md) plays the same role for queueing specs.
