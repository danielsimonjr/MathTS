# nExpectation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/expectation-probability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/expectation-probability.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nExpectation(fn: (x: f64) => f64, distSpec: Distribution | DistributedSpec | ConditionedSpec<Distribution>, opts?: NumericProbOptions): f64
```

**See Also:** [`conditioned`](../b-i/conditioned.md) · [`distributed`](../b-i/distributed.md) · [`expectation`](../b-i/expectation.md) · [`nProbability`](nProbability.md) · [`probability`](probability.md)
<!-- END GENERATED -->

Numeric expectation by Gauss-Kronrod quadrature or Monte Carlo (Wolfram `NExpectation`).

## Details

- `nExpectation(fn, distSpec, opts?)` defaults to the quadrature of `expectation`; `method: 'monteCarlo'` (with `samples`, default 50,000, and `seed`) averages the draws.

## Examples

### Basic Examples

```ts
nExpectation((x) => x * x, normalDist(0, 1)); // => 1.0000000000000002
```

## See Also

[`expectation`](../b-i/expectation.md) is the exact-or-quadrature form.
