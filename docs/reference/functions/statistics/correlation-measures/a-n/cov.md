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

Covariance of two vectors (a scalar), or of a matrix (rowvar = false).

## Details

- `cov(x, y)` is the sample covariance of two equal-length vectors; `cov(x)` of a 1-D sample is its sample variance.
- `cov(matrix)` gives the covariance matrix of the columns; `{ rowvar, bias, ddof, fweights, aweights, matrix, nanPolicy }` reshape the layout.

## Examples

### Basic Examples

```ts
cov([1, 2, 3], [3, 2, 1]); // => -1
cov([
  [1, 2],
  [3, 4],
  [5, 6],
]); // => [[4, 4], [4, 4]]
```

## See Also

{corrcoef@correlation-measures} normalizes it; {corrcov@correlation-measures} converts a matrix back.
