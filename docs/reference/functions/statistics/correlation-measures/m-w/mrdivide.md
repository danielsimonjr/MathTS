# mrdivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** package root

**Usage**

```ts
mrdivide(A: number, B: number): number
mrdivide(A: NumericSequence, B: number): number[]
mrdivide(A: NumericMatrix2D | DenseMatrix | SparseMatrix, B: number): number[][]
mrdivide(A: NumericSequence, B: NumericMatrix2D | DenseMatrix | SparseMatrix): number[]
mrdivide(A: NumericMatrix2D | DenseMatrix | SparseMatrix, B: NumericMatrix2D | DenseMatrix | SparseMatrix): number[][]
mrdivide(A: unknown, B: unknown): unknown
```

**See Also:** [`AbsoluteCorrelation`](../a-l/AbsoluteCorrelation.md) · [`BlomqvistBeta`](../a-l/BlomqvistBeta.md) · [`cholcov`](../a-l/cholcov.md) · [`corrcov`](../a-l/corrcov.md) · [`mldivide`](mldivide.md) · [`nearcorr`](nearcorr.md) · [`partialcorr`](partialcorr.md) · [`partialcorri`](partialcorri.md)
<!-- END GENERATED -->

Solve the linear system `X · B = A` (MATLAB matrix right division `A / B`).

## Details

- `mrdivide(A, B)` returns the `X` with `X * B = A`, computed as `(Bᵀ \ Aᵀ)ᵀ` with the same LU and least-squares paths as `mldivide`.
- A scalar `B` divides elementwise: each element of `A` is divided by `B`.
- `B` is a scalar or a 2-D matrix. When `B` is 2-D, `A` is a length-`n` vector or an `m x n` matrix, the column counts must match, and `X` is `m x k` (a length-`k` vector when `A` is a vector).
- A scalar `A` beside a 2-D `B`, and a 1-D `B`, throw a `TypeError` naming the side that is out of shape.
- `A` and `B` take a `number`, nested arrays, `DenseMatrix` or `SparseMatrix`. When the CAS layer is loaded, symbolic operands dispatch to a registered hook; numeric input always takes the numeric path.

## Examples

### Basic Examples

```ts
mrdivide(10, 4); // => 2.5
mrdivide(
  [
    [1, 2],
    [3, 4],
  ],
  2
); // => [[0.5, 1], [1.5, 2]]
mrdivide(
  [2, 6],
  [
    [3, 1],
    [1, 1],
  ]
); // => [-2, 8]
```

### Matrix Systems

```ts
mrdivide(
  [
    [1, 2, 3],
    [4, 5, 6],
  ],
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
); // => [[1, 2, 3], [4, 5, 6]]
```

## See Also

[`mldivide`](mldivide.md) is the left-division form `A · X = B`; [`linregress`](../a-l/linregress.md) fits a straight line by least squares.
