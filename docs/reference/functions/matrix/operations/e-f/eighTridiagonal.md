# eighTridiagonal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/banded-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/banded-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
eighTridiagonal(d: ArrayLike<number>, e: ArrayLike<number>, options: EighTridiagonalOptions & { eigvalsOnly: true; }): number[]
eighTridiagonal(d: ArrayLike<number>, e: ArrayLike<number>, options?: EighTridiagonalOptions & { eigvalsOnly?: false; }): TridiagonalEigenResult
```

**See Also:** [`eigBanded`](eigBanded.md) · [`eigvalsBanded`](eigvalsBanded.md) · [`eigvalshTridiagonal`](eigvalshTridiagonal.md) · [`pinvh`](../p-1/pinvh.md)
<!-- END GENERATED -->

Eigenpairs of a symmetric tridiagonal matrix from its two diagonals.

## Details

- `eighTridiagonal(d, e, options?)` runs the implicit QL method on the diagonal `d` and off-diagonal `e` (length `n-1`) without forming the dense matrix; returns `{ values, vectors }` with ascending values and column eigenvectors.
- The selection options (`select`, `selectRange`) keep a subset like [`eigBanded`](eigBanded.md).

## Options

- `options.eigvalsOnly` — return only the eigenvalues.
- `options.select` / `options.selectRange` — `'a'` all, `'v'` value interval `(lo, hi]`, `'i'` 0-based index range.

## Examples

### Basic Examples

```ts
eighTridiagonal([2, 2], [1]).values; // => [1, 3]
```

## See Also

[`eigvalshTridiagonal`](eigvalshTridiagonal.md) is the eigenvalue-only entry, and [`eigBanded`](eigBanded.md) generalizes to wider bands.
