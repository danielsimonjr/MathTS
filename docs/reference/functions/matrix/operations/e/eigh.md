# eigh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/eigh-svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/eigh-svd.ts)

**Surfaces:** functions export

**Usage**

```ts
eigh(A: LinalgMatrixInput, options: EighOptions & ({ eigvalsOnly: true; } | { eigvals_only: true; })): number[]
eigh(A: LinalgMatrixInput, options?: EighOptions & { eigvalsOnly?: false; eigvals_only?: false; }): EighResult
eigh(A: LinalgMatrixInput, options?: EighOptions): EighResult | number[]
```

**See Also:** [`condeig`](../c-1/condeig.md) · [`eigsK`](eigsK.md) · [`eigvalsh`](eigvalsh.md) · [`gsvd`](../f-h/gsvd.md) · [`svdappend`](../s-3/svdappend.md) · [`svdsketch`](../s-3/svdsketch.md) · [`svdvals`](../s-3/svdvals.md)
<!-- END GENERATED -->

Eigenvalues and orthonormal eigenvectors of a symmetric or Hermitian matrix.

## Details

- `eigh(A, options?)` returns `{ values, vectors }` with `values` ascending and `vectors` orthonormal columns, reading one triangle by default.
- `options.b` solves the generalized problem with type `1`, `2`, or `3` (`A v = λ B v`, `A B v = λ v`, `B A v = λ v`); `B` must be symmetric positive-definite.
- `subsetByIndex` picks an inclusive 0-based index range and `subsetByValue` the half-open value interval `(lo, hi]`; snake-case aliases work.
- `eigvalsOnly` (or `eigvals_only`) returns just the eigenvalue array.

## Options

- `options.uplo` / `options.lower` — which triangle to read (default lower, `'L'`).
- `options.b`, `options.type` — generalized problem and its type (default `1`).
- `options.eigvalsOnly` / `eigvals_only` — eigenvalues only.
- `options.subsetByIndex` / `subset_by_index` — inclusive `[lo, hi]` index range.
- `options.subsetByValue` / `subset_by_value` — half-open `(lo, hi]` value interval.
- `options.checkFinite` — reject non-finite entries (default `true`).

## Examples

### Basic Examples

```ts
eigh([
  [2, 1],
  [1, 2],
]).values; // => [1, 3]
```

### Scope

```ts
eigh(
  [
    [2, 1],
    [1, 2],
  ],
  { eigvalsOnly: true }
); // => [1, 3]
```

## See Also

[`eigvalsh`](eigvalsh.md) is the eigenvalue-only entry, and [`eig`](eig.md) handles the nonsymmetric case.
