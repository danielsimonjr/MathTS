# ecdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/distances.ts)

**Surfaces:** functions export

**Usage**

```ts
ecdf(x: Vec): ECDFResult
ecdf(x: Vec, options: EcdfOptions): EcdfEstimate
```

**See Also:** [`energyDistance`](energyDistance.md) · [`mutualInformation`](../m-w/mutualInformation.md) · [`wassersteinDistance`](../m-w/wassersteinDistance.md)
<!-- END GENERATED -->

Empirical CDF step points, with the SciPy and the MATLAB (censoring) forms.

## Details

- `ecdf(x)` returns the step points `{ x, y, evaluate }` plus the SciPy `cdf`, `sf` and the Greenwood `confidenceInterval(level, method)` ('linear' or 'log-log'); an empty sample or a NaN throws.
- With options (`censoring`, `frequency`, `function`, `alpha`) the result is the Kaplan-Meier estimate `{ x, y, lower, upper, evaluate }` or the Nelson-Aalen cumulative hazard; NaN observations are left out there.

## Examples

### Basic Examples

```ts
ecdf([1, 2, 3, 4]).y; // => [0.25, 0.5, 0.75, 1]
```

## See Also

[`survivalModelFit`](../../survival-analysis/a-s/survivalModelFit.md) is the Kaplan-Meier object form.
