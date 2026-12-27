# eigsK

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/eigh-svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/eigh-svd.ts)

**Surfaces:** functions export

**Usage**

```ts
eigsK(A: LinalgMatrixInput, k?: number, sigma?: EigsSigma, options?: EigsKOptions): EigsKResult
```

**See Also:** [`condeig`](../c-1/condeig.md) · [`eigh`](eigh.md) · [`eigvalsh`](eigvalsh.md) · [`gsvd`](../f-h/gsvd.md) · [`svdappend`](../s-3/svdappend.md) · [`svdsketch`](../s-3/svdsketch.md) · [`svdvals`](../s-3/svdvals.md)
<!-- END GENERATED -->

Select `k` eigenvalues and eigenvectors of a square matrix by a criterion or shift.

## Details

- `eigsK(A, k?, sigma?, options?)` computes the full eigensystem and returns `k` selected entries as `{ values, vectors, vectorsIm }`. The default `k` is `min(6, n)`.
- The criterion `sigma` selects `'largestabs'` (default), `'smallestabs'`, `'largestreal'`, `'smallestreal'`, `'largestimag'`, `'smallestimag'`, the SciPy aliases `'LM'`, `'SM'`, `'LR'`, `'SR'`, `'LI'`, `'SI'`, or a numeric shift for the `k` values closest to it.
- A numeric shift on a nonsingular `A - sigma·I` computes the inverse through LU shift-invert for accuracy near `sigma`.
- `options.computeVectors: false` returns the values with empty vectors.

## Options

- `k` — number of eigenpairs (default `min(6, n)`).
- `sigma` — selection criterion or numeric shift (default `'largestabs'`).
- `options.computeVectors` — set `false` to skip eigenvectors.

## Examples

### Basic Examples

```ts
eigsK(
  [
    [2, 1],
    [1, 2],
  ],
  1
).values[0].re; // => 3
```

## See Also

[`eigvals`](eigvals.md) lists all eigenvalues, and [`eigsSparse`](eigsSparse.md) runs the matrix-free Arnoldi variant for large operators.
