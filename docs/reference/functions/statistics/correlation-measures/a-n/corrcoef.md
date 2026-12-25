# corrcoef

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/covariance.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/covariance.ts)

**Surfaces:** functions export

**Usage**

```ts
corrcoef(x: number[][], opts?: CovLayoutOptions): number[][]
corrcoef(x: Vec, y: Vec, opts?: CovLayoutOptions): number[][]
corrcoef(x: number[][], y: number[][], opts?: CovLayoutOptions): number[][]
corrcoef(x: Vec, opts?: CovLayoutOptions): number
corrcoef(x: VectorMatrix, opts?: CovLayoutOptions): OutputMatrix
```

**See Also:** [`cov`](cov.md)
<!-- END GENERATED -->

Pearson correlation-coefficient matrix with a unit diagonal.

## Details

- `corrcoef(x, y)` gives `[[1, r], [r, 1]]` for two vectors; `corrcoef(matrix)` correlates the columns, and `{ rowvar: true }` reads the rows as variables.

## Examples

### Basic Examples

```ts
corrcoef([1, 2, 3, 4, 5], [2, 4, 5, 8, 10]); // => [[1, 0.9901475429766744], [0.9901475429766744, 1]]
corrcoef([
  [1, 2],
  [3, 4],
  [5, 6],
]); // => [[1, 1], [1, 1]]
```

## See Also

{cov@correlation-measures} is the un-normalized form.
