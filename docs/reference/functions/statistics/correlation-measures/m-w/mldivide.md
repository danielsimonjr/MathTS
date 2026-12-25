# mldivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** package root

**Usage**

```ts
mldivide(A: number, B: number): number
mldivide(A: number, B: NumericSequence): number[]
mldivide(A: number, B: NumericMatrix2D | DenseMatrix | SparseMatrix): number[][]
mldivide(A: NumericMatrix2D | DenseMatrix | SparseMatrix, B: NumericSequence): number[]
mldivide(A: NumericMatrix2D | DenseMatrix | SparseMatrix, B: NumericMatrix2D | DenseMatrix | SparseMatrix): number[][]
mldivide(A: unknown, B: unknown): unknown
```

**See Also:** [`AbsoluteCorrelation`](../a-l/AbsoluteCorrelation.md) · [`BlomqvistBeta`](../a-l/BlomqvistBeta.md) · [`cholcov`](../a-l/cholcov.md) · [`corrcov`](../a-l/corrcov.md) · [`mrdivide`](mrdivide.md) · [`nearcorr`](nearcorr.md) · [`partialcorr`](partialcorr.md) · [`partialcorri`](partialcorri.md)
<!-- END GENERATED -->

Solve the linear system `A · X = B` (MATLAB matrix left division `A \ B`).

## Details

- `mldivide(A, B)` returns the `X` with `A * X = B`, in the shape of `B`.
- For a square nonsingular `A` the solve runs LU with partial pivoting. For rectangular, overdetermined or singular `A` it returns the minimum-norm linear least-squares solution.
- A scalar `A` divides elementwise: each element of `B` is divided by `A`.
- `A` and `B` take a `number`, nested arrays, `DenseMatrix` or `SparseMatrix`. A 1-D vector is a valid `B`, not a valid `A`.
- When `A` is 2-D, `B` must be a vector or matrix whose row count equals the row count of `A`; a mismatch throws a `RangeError` naming both sizes.
- When the CAS layer is loaded, symbolic operands dispatch to a registered hook; numeric input always takes the numeric path.

## Examples

### Basic Examples

```ts
mldivide(2, 10); // => 5
mldivide(4, [
  [8, 4],
  [2, 10],
]); // => [[2, 1], [0.5, 2.5]]
mldivide(
  [
    [2, 0],
    [1, 3],
  ],
  [4, 9]
); // => [2, 2.3333333333333335]
```

### Least-Squares Systems

```ts
mldivide(
  [
    [1, 1],
    [1, 2],
    [1, 3],
  ],
  [2, 3, 5]
); // => [0.33333333333333437, 1.4999999999999993]
mldivide(
  [
    [1, 2],
    [2, 4],
  ],
  [3, 6]
); // => [0.5999999999999999, 1.1999999999999997]
```

## See Also

[`mrdivide`](mrdivide.md) right-multiplies: `X · B = A`. [`linregress`](../a-l/linregress.md) fits a straight line through bivariate data.
