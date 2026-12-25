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

The eigenvalues and eigenvectors of a square matrix.

## Details

- `eig(A)` returns `{ values, vectors, vectorsIm, isSymmetric, repeatedEigenvalues }`. `values[k]` is `{ re, im }`, and `vectors[k]` is the eigenvector of `values[k]`.
- `vectors` holds the eigenvectors as rows; pass `vectorLayout: 'columns'` to hold them as columns. For a complex-conjugate eigenvalue pair, `vectors` holds the real part and `vectorsIm` the imaginary part.
- Pass `{ b: B }` to solve the generalized problem `A v = λ B v`; `B` must be square with the shape of `A`.
- `isSymmetric` is `true` for a symmetric input up to rounding, which keeps the QR iteration on the symmetric path. `repeatedEigenvalues` lists each eigenvalue that occurs at least twice with its count of independent eigenvectors.
- Non-finite entries throw a `RangeError` before the iteration starts.

## Options

- `left` — also return the left eigenvectors (`leftVectors`, `leftVectorsIm`).
- `right` / `computeVectors` — set `false` to skip the eigenvectors.
- `vectorLayout` — `'rows'` (default) or `'columns'`.
- `b` — the matrix of a generalized eigenvalue problem.
- `maxIterations` — QR-iteration bound per eigenvalue; a positive integer or `Infinity`.

## Examples

### Basic Examples

```ts
eig([
  [2, 0],
  [0, 3],
]).values; // => [{re: 2, im: 0}, {re: 3, im: 0}]
eig([
  [3, 1],
  [1, 2],
]).vectors; // => [[0.85065080835204, 0.5257311121191336], [-0.5257311121191337, 0.85065080835204]]
eig([
  [0, 1],
  [-1, 0],
]).values; // => [{re: 0, im: 1}, {re: 0, im: -1}]
eig(
  [
    [2, 0],
    [0, 2],
  ],
  {
    b: [
      [2, 0],
      [0, 2],
    ],
  }
).values; // => [{re: 1, im: 0}, {re: 1, im: 0}]
```

## See Also

[`eigvals`](eigvals.md) returns the eigenvalues alone, [`powerIteration`](../p-2/powerIteration.md) the dominant one, and [`matrixSchur`](../m/matrixSchur.md) the Schur form behind the iteration.
