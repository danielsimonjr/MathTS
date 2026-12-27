# fitLocScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/parameter-assumptions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/parameter-assumptions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fitLocScale(familyOrDist: Distribution | string, data: ArrayLike<f64>, shapeParams?: readonly f64[]): FitLocScaleResult
```

**See Also:** [`distributionParameterAssumptions`](distributionParameterAssumptions.md) · [`distributionParameterQ`](distributionParameterQ.md)
<!-- END GENERATED -->

Method-of-moments `loc` and `scale` for a family given sample data.

## Details

- `fitLocScale(familyOrDist, data, shapeParams?)` matches the sample mean and standard deviation against the base law's moments; where they are undefined (for example `tDist(1)`), it matches the sample median and interquartile range instead.

## Examples

### Basic Examples

```ts
fitLocScale('Normal', [1, 2, 3, 4, 5]); // => { loc: 3, scale: 1.4142135623730951 }
```

## See Also

[`mle`](../../likelihood-estimation/m-p/mle.md) fits by likelihood instead of moments.
