# EigenvalueDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/spectral-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/spectral-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
EigenvalueDecomposition(A: LinalgMatrixInput): EigenvalueDecompositionResult
```

**See Also:** [`OrderedSchurDecomposition`](../n-o/OrderedSchurDecomposition.md)
<!-- END GENERATED -->

Diagonalize a diagonalizable square matrix as `S·D·S⁻¹`.

## Details

- `EigenvalueDecomposition(A)` returns `{ S, D }` with `A·S = S·D` and `D` the diagonal matrix of eigenvalues (ordered, as `Complex` entries when any is complex).
- For a repeated real eigenvalue, the routine re-derives an orthonormal eigenbasis for the eigenspace from the singular vectors of `A - λI`, so a complete eigenbasis is required; a diagonalization of a defective matrix throws instead of returning an approximate one.
- The eigenvector columns are normalized to unit length and ordered by eigenvalue magnitude, descending.

## Options

- None.

## Examples

### Basic Examples

```ts
const r = EigenvalueDecomposition([
  [2, 0],
  [0, 3],
]);
r.D; // => [[3, 0], [0, 2]]
```

## See Also

[`eig`](eig.md) in the bridge category is SciPy-style, and [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) tests the property this function requires.
