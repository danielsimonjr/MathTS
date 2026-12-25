# cov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/covariance.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/covariance.ts)

**Surfaces:** functions export

**Usage**

```ts
cov(x: number[][], opts?: CovLayoutOptions): number[][]
cov(x: Vec | number[][], yOrOpts?: Vec | CovLayoutOptions, ddofOrOpts?: number | CovLayoutOptions, opts?: CovLayoutOptions): number | number[][]
cov(x: Vec | VectorMatrix, y: Vec | VectorMatrix, ddofOrOpts?: number | CovLayoutOptions, opts?: CovLayoutOptions): number | number[][]
cov(x: VectorMatrix, y?: undefined | CovLayoutOptions, ddof?: number, opts?: CovLayoutOptions): number | OutputMatrix
```

**See Also:** [`corrcoef`](corrcoef.md)
<!-- END GENERATED -->
