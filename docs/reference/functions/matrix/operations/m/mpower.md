# mpower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** package root

**Usage**

```ts
mpower(A: number, p: number): number
mpower(A: DenseMatrix, p: number): DenseMatrix
mpower(A: LinalgMatrixInput, p: number): number[][] | DenseMatrix
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

The matrix (or scalar) power `A^p`.

## Details

- `mpower(A, p)` dispatches on `p`: exponent `0` gives the identity, a positive integer is binary exponentiation, a negative integer inverts `A` through its LU factors and squares to `|p|`, and a non-integer real exponent computes `expm(p · logm(A))` when the logarithm exists, falling back to the eigendecomposition.
- `mpower(2, 10)` is `Math.pow`, so a scalar first argument returns a number.
- An integer power returns a `DenseMatrix` when the input is a `DenseMatrix` and a nested array otherwise. `p` must be finite, and any non-finite entry of `A` throws.
- A non-positive-definite input of a fractional exponent has no real matrix logarithm and reports it; a singular matrix cannot take a negative power.

## Examples

### Basic Examples

```ts
mpower(
  [
    [2, 0],
    [0, 3],
  ],
  2
); // => [[4, 0], [0, 9]]
mpower(
  [
    [2, 0],
    [0, 3],
  ],
  -1
); // => [[0.5, 0], [0, 0.3333333333333333]]
mpower(2, 10); // => 1024
```

## See Also

[`matrixExpm`](../../../functions/typed/m-1/matrixExpm.md) and [`matrixLogm`](../../../functions/typed/m-1/matrixLogm.md) are the paths the fractional exponent walks through.
