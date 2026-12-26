# lstsq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/svd/lstsq.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/svd/lstsq.ts)

**Surfaces:** functions export

**Usage**

```ts
lstsq(A: DecompositionMatrixInput, b: readonly number[] | Float64Array, options: LstsqOptions & { fullOutput: true; }): LstsqResult<number[]>
lstsq(A: DecompositionMatrixInput, b: readonly (readonly number[])[], options: LstsqOptions & { fullOutput: true; }): LstsqResult<number[][]>
lstsq(A: DecompositionMatrixInput, b: DenseMatrix | SparseMatrix, options: LstsqOptions & { fullOutput: true; }): LstsqResult<number[] | number[][]>
lstsq(A: DecompositionMatrixInput, b: readonly number[] | Float64Array, options?: LstsqOptions & { fullOutput?: false; }): number[]
lstsq(A: DecompositionMatrixInput, b: readonly (readonly number[])[], options?: LstsqOptions & { fullOutput?: false; }): number[][]
lstsq(A: DecompositionMatrixInput, b: DenseMatrix | SparseMatrix, options?: LstsqOptions & { fullOutput?: false; }): number[] | number[][]
lstsq(A: DecompositionMatrixInput, b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix | SparseMatrix, options?: LstsqOptions): number[] | number[][] | LstsqResult<number[] | number[][]>
lstsq(A: DecompositionMatrixInput | NumericOrUnitMatrix, b: readonly NumericOrUnit[], options?: LstsqOptions & { fullOutput?: false; }): NumericOrUnit[]
lstsq(A: DecompositionMatrixInput | NumericOrUnitMatrix, b: readonly NumericOrUnit[] | NumericOrUnitMatrix, options: LstsqOptions & { fullOutput: true; }): UnitLstsqResult
lstsq(A: DecompositionMatrixInput | NumericOrUnitMatrix, b: NumericOrUnitMatrix, options?: LstsqOptions & { fullOutput?: false; }): NumericOrUnit[] | NumericOrUnit[][]
```

<!-- END GENERATED -->

Least-squares solution of `A·x ≈ b` with rank control.

## Details

- `lstsq(A, b, options?)` solves `min ‖A·x − b‖₂` by column-pivoted Householder QR (SVD when `rcond`/`cond` or `fullOutput` is set); a rank-deficient or wide system returns the minimum-norm solution, matching NumPy `lstsq`.
- `A` and `b` may hold `Unit` entries; the unit of `x_j` is the unit of `b` over the unit of column `j` of `A`.
- `rcond` cuts singular values at `rcond · max(S)` (`null` uses the machine-epsilon default; negative uses plain epsilon).

## Options

- `options.rcond` / `options.cond` — singular-value cutoff.
- `options.fullOutput` — return `{ x, residuals, rank, singularValues }`.

## Examples

### Basic Examples

```ts
lstsq(
  [
    [1, 0],
    [1, 1],
    [1, 2],
  ],
  [1, 2, 3]
); // => [1, 1]
```

### Scope

```ts
lstsq(
  [
    [2, 0],
    [0, 3],
  ],
  [4, 6],
  { fullOutput: true }
).residuals; // => []
```

## See Also

[`lstsqFull`](lstsqFull.md) always returns the structured result, and [`lsqr`](lsqr.md) runs iteratively.
