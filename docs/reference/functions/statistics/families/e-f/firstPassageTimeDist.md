# firstPassageTimeDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/passage-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/passage-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
firstPassageTimeDist(process: DiscreteMarkovProcessSpec | ContinuousMarkovProcessSpec, targets: number | readonly number[]): Distribution
```

**See Also:** [`coxianDist`](../c-d/coxianDist.md)
<!-- END GENERATED -->

Distribution of the first-passage time of a finite Markov chain.

## Details

- The process is a `DiscreteMarkovProcess` or `ContinuousMarkovProcess`; `targets` is a 0-based state or list.
- The chain must reach a target with probability 1.
- The time is a discrete law for a discrete-time chain and a phase-type law for a continuous-time chain.

## Examples

### Basic Examples

```ts
firstPassageTimeDist(
  DiscreteMarkovProcess(0, [
    [0.5, 0.5],
    [0.25, 0.75],
  ]),
  1
).mean; // => 2
```

## See Also

[`coxianDist`](../c-d/coxianDist.md), [`hypoexponentialDist`](../h-j/hypoexponentialDist.md), [`geometricDist`](../g/geometricDist.md), and [`DiscreteMarkovProcess`](../../stochastic-processes/a-d/DiscreteMarkovProcess.md).
