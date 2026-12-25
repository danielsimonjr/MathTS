# pdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pdf(dist: Distribution, x: f64): f64
pdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[]
pdf(dist: MultivariateDistribution, x: number[]): f64
pdf(name: string, x: NumericArg, ...params: NumericArg[]): NumericResult
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Density or mass of `dist` at `x` (Wolfram `PDF`), with the MATLAB name form.

## Details

- `pdf(dist, x)` evaluates the object form; `pdf(name, x, ...params)` is the MATLAB form by family name with broadcasting, as `distributionByName` reads it.

## Examples

### Basic Examples

```ts
pdf(normalDist(0, 1), 0); // => 0.3989422804014327
pdf('Normal', [0, 1], 0, 1); // => [0.3989422804014327, 0.24197072451914337]
```

## See Also

[`cdf`](../b-i/cdf.md) integrates it; [`distributionByName`](../../named-distributions/b-h/distributionByName.md) reads the name form.
