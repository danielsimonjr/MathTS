# eigBanded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/banded-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/banded-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
eigBanded(aBand: ComplexOrRealMatrixInput, options: EigBandedOptions & { eigvalsOnly: true; }): number[]
eigBanded(aBand: ComplexOrRealMatrixInput, options?: EigBandedOptions & { eigvalsOnly?: false; }): BandedEigenResult
```

**See Also:** [`eighTridiagonal`](eighTridiagonal.md) · [`eigvalsBanded`](eigvalsBanded.md) · [`eigvalshTridiagonal`](eigvalshTridiagonal.md) · [`pinvh`](../p-1/pinvh.md)
<!-- END GENERATED -->

Eigenvalues and eigenvectors of a symmetric or Hermitian band matrix.

## Details

- `eigBanded(aBand, options?)` reduces the band to tridiagonal form by bulge chasing and runs the QL iteration, so the dense matrix is never formed. Returns `{ values, vectors }` with ascending real eigenvalues and orthonormal column eigenvectors.
- The band storage is `(u+1) × n` for a half-bandwidth `u`: upper form has `aBand[u + i - j][j] = A[i][j]` for `i <= j` (diagonal in the last row); lower form has `aBand[i - j][j]`.
- See [`eigvalsBanded`](eigvalsBanded.md) for the eigenvalue-only variant; the same selection options apply to both.

## Options

- `options.lower` — read lower-stored bands when `true` (default upper).
- `options.eigvalsOnly` — return only eigenvalues when `true`.
- `options.select` / `options.selectRange` — choose all (`'a'`, default), a value interval `'v'` (eigenvalues in `(lo, hi]`), or index range `'i'`.

## Examples

### Basic Examples

```ts
eigBanded([
  [0, 1],
  [2, 2],
]).values; // => [1, 3]
```

## See Also

[`eigvalsBanded`](eigvalsBanded.md) skips the vectors, and [`eighTridiagonal`](eighTridiagonal.md) runs directly on the two tridiagonal diagonals.
