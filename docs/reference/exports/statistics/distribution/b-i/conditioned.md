# conditioned

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/expectation-probability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/expectation-probability.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
conditioned<T extends Distribution | ProbabilityEvent>(target: T, condition: ProbabilityEvent): ConditionedSpec<T>
```

**See Also:** [`distributed`](distributed.md) · [`expectation`](expectation.md) · [`nExpectation`](../l-t/nExpectation.md) · [`nProbability`](../l-t/nProbability.md) · [`probability`](../l-t/probability.md)
<!-- END GENERATED -->

A conditioned event or distribution (Wolfram `Conditioned`).

## Details

- `conditioned(dist, [low, high])` truncates the law for `expectation` and `probability`; a predicate condition divides; `conditioned(event, condition)` conditions an event itself.

## Examples

### Basic Examples

```ts
conditioned(normalDist(0, 1), [0, 1]).kind; // => 'conditioned'
```

## See Also

[`expectation`](expectation.md) evaluates under the condition.
