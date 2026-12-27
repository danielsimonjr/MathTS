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

Matrix power `A^p` for a scalar, a `DenseMatrix`, or any accepted matrix input.

## Details

- `mpower(A, p)` with a scalar `A` is plain `Math.pow`; with a matrix it is the full square-matrix power, `A` square and `p` a finite number.
- An integer `p > 0` uses binary exponentiation; a negative integer inverts `A` with the LU factors and raises the inverse; `p = 0` gives the identity.
- A non-integer `p` first tries `expm(p · logm(A))`, which works even for defective matrices with positive real eigenvalues; without a real logarithm it falls back to the eigendecomposition and throws when an eigenvalue is negative or non-real.
- A `DenseMatrix` input returns a `DenseMatrix`; nested-array input returns `number[][]`.

## Examples

### Basic Examples

```ts
mpower(2, 10); // => 1024
mpower(
  parallelMatrix([
    [2, 0],
    [0, 3],
  ]),
  2
).toArray(); // => [[4, 0], [0, 9]]
mpower(
  parallelMatrix([
    [2, 0],
    [0, 3],
  ]),
  0.5
).toArray(); // => [[1.4142135623730951, 0], [0, 1.7320508075688772]]
```

## See Also

[`matMul`](matMul.md), [`luSolve`](../l/luSolve.md), [`eig`](../e/eig.md), [`chol`](../c-1/chol.md).
