# ccdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ccdf(dist: Distribution, x: f64): f64
ccdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md) · [`iccdf`](iccdf.md)
<!-- END GENERATED -->

Survival probability `P(X > x)` of `dist`.

## Details

- `ccdf(dist, x)` calls the distribution’s survival function. Where the distribution implements a direct upper tail, this avoids subtracting a probability close to 1 from 1.

## Examples

### Basic Examples

```ts
ccdf(normalDist(0, 1), 1.96); // => 0.02499789514822065
```

### Scope

For a count of heads in two fair coin flips, exceeding one head requires two heads. A vector of thresholds gives one probability per threshold.

```ts
ccdf(binomialDist(2, 0.5), [0, 1, 2]); // => [0.75, 0.25, 0]
```

## See Also

[`sf`](../l-t/sf.md) is the same quantity; [`cdf`](cdf.md) is the mirror.
