# nProbability

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/expectation-probability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/expectation-probability.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nProbability(event: ProbabilityEvent | ConditionedSpec<ProbabilityEvent>, distSpec: Distribution | DistributedSpec | ConditionedSpec<Distribution>, opts?: NumericProbOptions): f64
```

**See Also:** [`conditioned`](../b-i/conditioned.md) · [`distributed`](../b-i/distributed.md) · [`expectation`](../b-i/expectation.md) · [`nExpectation`](nExpectation.md) · [`probability`](probability.md)
<!-- END GENERATED -->

Numeric probability by exact tails or Monte Carlo (Wolfram `NProbability`).

## Details

- `nProbability(event, distSpec, opts?)` defaults to the exact-or-quadrature form of `probability`; `method: 'monteCarlo'` (with `samples` and `seed`) counts the draws.

## Examples

### Basic Examples

```ts
nProbability((x) => x > 1, normalDist(0, 1)); // => 0.15865525393145707
```

## See Also

[`probability`](probability.md) is the exact form.
