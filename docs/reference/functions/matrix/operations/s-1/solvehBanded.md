# solvehBanded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/circulant-toeplitz.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/circulant-toeplitz.ts)

**Surfaces:** functions export

**Usage**

```ts
solvehBanded(ab: readonly (readonly number[])[], b: readonly number[], options?: SolvehBandedOptions): number[]
solvehBanded(ab: readonly (readonly number[])[], b: readonly (readonly number[])[], options?: SolvehBandedOptions): number[][]
solvehBanded(ab: ComplexOrRealMatrixInput, b: NestedScalars, options?: SolvehBandedOptions): NestedRealOrComplex
```

**See Also:** [`matmulToeplitz`](../m-n/matmulToeplitz.md) · [`solveCirculant`](solveCirculant.md)
<!-- END GENERATED -->

Solve a Hermitian positive-definite banded system (upper-stored bands).

## Details

- `solvehBanded(ab, b, options?)` solves `A·x = b` from the `(u+1) × n` band storage `ab` (the SciPy `solveh_banded` layout, diagonal in the last row); a `lower: true` option reads the lower-stored band instead.
- `b` may be a vector or a matrix with right-hand sides as columns.

## Options

- `options.lower` — read a lower-stored band when `true`.

## Examples

### Basic Examples

```ts
solvehBanded(
  [
    [2, 1],
    [1, 3],
  ],
  [1, 2]
); // => [0.5, 0.5]
```

## See Also

[`choSolveBanded`](../c-1/choSolveBanded.md) takes the Cholesky factor instead, and [`solveCirculant`](solveCirculant.md) multiplies the circulant family.
