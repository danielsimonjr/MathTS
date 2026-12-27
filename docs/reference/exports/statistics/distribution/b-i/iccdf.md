# iccdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
iccdf(dist: Distribution, q: f64): f64
iccdf(dist: Distribution, q: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md)
<!-- END GENERATED -->

Finds a quantile from an upper-tail probability.

## Details

- Give the upper-tail probability directly. For a continuous law this is the quantile at `1 - p`, but forming that difference first can round a small tail away.

## Examples

### Basic Examples

```ts
iccdf(normalDist(0, 1), 0.025); // => 1.959963984540054
```

## See Also

[`isf`](isf.md) is the Wolfram-flavored name.
