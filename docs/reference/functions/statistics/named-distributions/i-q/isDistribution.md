# isDistribution

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/is-distribution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/is-distribution.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isDistribution(v: unknown): v is Distribution
```

<!-- END GENERATED -->

Type guard for a univariate distribution object.

## Details

- `isDistribution(v)` checks the `pdf`, `cdf` and `sf` functions; anything else is false.

## Examples

### Basic Examples

```ts
isDistribution(fitdist([1, 2, 3, 4, 5], 'Normal')); // => true
```

## See Also

[`distributionByName`](../b-h/distributionByName.md) builds the objects it guards.
