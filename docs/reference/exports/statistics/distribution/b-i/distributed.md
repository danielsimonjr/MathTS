# distributed

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/expectation-probability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/expectation-probability.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
distributed(variable: string, distribution: Distribution): DistributedSpec
```

**See Also:** [`conditioned`](conditioned.md) · [`expectation`](expectation.md) · [`nExpectation`](../l-t/nExpectation.md) · [`nProbability`](../l-t/nProbability.md) · [`probability`](../l-t/probability.md)
<!-- END GENERATED -->

Bind a variable label to a distribution (Wolfram `Distributed[x, dist]`).

## Details

- `distributed(variable, distribution)` returns the binding; it can stand in for the distribution in `expectation`, `probability` and their numeric forms.

## Examples

### Basic Examples

```ts
distributed('x', normalDist(0, 1)).variable; // => 'x'
```

## See Also

[`conditioned`](conditioned.md) adds a condition; [`expectation`](expectation.md) reads the binding.
