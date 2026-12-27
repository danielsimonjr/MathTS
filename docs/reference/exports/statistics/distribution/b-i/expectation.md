# expectation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/expectation-probability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/expectation-probability.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
expectation(fn: (x: f64) => f64, distSpec: Distribution | DistributedSpec | ConditionedSpec<Distribution>, opts?: ExpectOptions): f64
```

**See Also:** [`conditioned`](conditioned.md) · [`distributed`](distributed.md) · [`nExpectation`](../l-t/nExpectation.md) · [`nProbability`](../l-t/nProbability.md) · [`probability`](../l-t/probability.md)
<!-- END GENERATED -->

Expected value `E[fn(X)]` under `dist` (Wolfram `Expectation`).

## Details

- `expectation(fn, distSpec)` takes a `Distribution`, a `distributed('x', dist)` descriptor or a `conditioned(dist, cond)` one; a conditioned interval truncates the law, and a conditioned predicate divides by the condition probability.
- `opts` takes integration bounds and tolerance.

## Examples

### Basic Examples

```ts
expectation((x) => x, normalDist(2, 1)); // => 2.0000000000000004
```

## See Also

[`nExpectation`](../l-t/nExpectation.md) is the numeric form; [`probability`](../l-t/probability.md) integrates an event.
