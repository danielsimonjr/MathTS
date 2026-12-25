# probability

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/expectation-probability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/expectation-probability.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
probability(event: ProbabilityEvent | ConditionedSpec<ProbabilityEvent>, distSpec: Distribution | DistributedSpec | ConditionedSpec<Distribution>, opts?: ExpectOptions): f64
```

**See Also:** [`conditioned`](../b-i/conditioned.md) · [`distributed`](../b-i/distributed.md) · [`expectation`](../b-i/expectation.md) · [`nExpectation`](nExpectation.md) · [`nProbability`](nProbability.md)
<!-- END GENERATED -->

Probability of an event under `dist` (Wolfram `Probability`).

## Details

- `probability(event, distSpec)` uses the exact `cdf`/`sf`/`pmf` for intervals and inequalities, so tail probabilities carry no quadrature error; a general predicate integrates. A `conditioned` event divides by the condition probability.

## Examples

### Basic Examples

```ts
probability((x) => x > 0, normalDist(0, 1)); // => 0.49999999999999994
```

## See Also

[`nProbability`](nProbability.md) is the Monte Carlo form.
