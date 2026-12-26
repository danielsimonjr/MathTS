# eig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/eigen/eig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/eigen/eig.ts)

**Surfaces:** package root

**Usage**

```ts
eig(matrix: DecompositionMatrixInput, options?: EigOptions): EigResult
```

**See Also:** [`balanceForEig`](../a-b/balanceForEig.md) · [`eigvals`](eigvals.md) · [`powerIteration`](../p-2/powerIteration.md)
<!-- END GENERATED -->

Eigendecomposition of a square matrix: values, vectors and their imaginary parts.

## Details

- Returns `{ values, vectors, vectorsIm, isSymmetric, repeatedEigenvalues }`. Every eigenvalue is `{ re, im }`; eigenvector rows (the default layout) are the real parts, and `vectorsIm` holds the imaginary parts, all zero for real eigenvalues.
- The general algorithm is the JAMA EISPACK `orthes` + `hqr2` path (Householder to Hessenberg, then Francis double-shift implicit QR), so non-symmetric matrices get complex-conjugate pairs correctly.
- `options.left: true` adds `leftVectors` and `leftVectorsIm`; `vectorLayout: 'columns'` switches the eigenvector matrices to the NumPy/SciPy column layout.
- `isSymmetric` is a relative test against `8 * n * eps * ‖A‖_F` and only reports; it never changes the solver.

## Examples

### Basic Examples

```ts
eig(
  parallelMatrix([
    [2, 0],
    [0, 3],
  ])
).values; // => [{ re: 2, im: 0 }, { re: 3, im: 0 }]
eig(
  parallelMatrix([
    [2, 0],
    [0, 3],
  ])
).isSymmetric; // => true
```

## See Also

[`eigvalsWasm`](../e/eigvalsWasm.md), [`powerIteration`](../p-2/powerIteration.md), [`matrixSchur`](../m/matrixSchur.md), [`mpower`](../m/mpower.md).
