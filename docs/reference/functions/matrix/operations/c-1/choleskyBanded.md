# choleskyBanded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/cholesky-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/cholesky-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
choleskyBanded(ab: LinalgMatrixInput, options?: ChoFactorOptions): number[][]
```

**See Also:** [`choFactor`](choFactor.md) · [`choSolve`](choSolve.md) · [`choSolveBanded`](choSolveBanded.md) · [`cho_factor`](cho_factor.md) · [`cho_solve`](cho_solve.md) · [`cho_solve_banded`](cho_solve_banded.md) · [`cholFlag`](cholFlag.md) · [`cholesky_banded`](cholesky_banded.md)
<!-- END GENERATED -->

Factor a banded Hermitian positive-definite matrix in band storage.

## Details

- `choleskyBanded(ab, options?)` factors a matrix stored band-wise. With half-bandwidth `u` and `bw1 = u+1` band rows, a lower-stored entry `A[i, j]` lives at `ab[i - j][j]` (diagonal at row 0) and an upper-stored entry at `ab[u + i - j][j]` (diagonal at row `u`).
- Returns the factor `cb` in the same band layout: `U` by default, `L` with `{ lower: true }`.
- A non-positive leading minor (the matrix stops positive definite) throws.

## Options

- `options.lower` — read and return the lower band factor when `true` (default `false`).
- `options.checkFinite` — reject a non-finite input when `true` (default `true`).

## Examples

### Basic Examples

```ts
choleskyBanded([
  [0, 1],
  [4, 3],
]); // => [[0, 0.5], [2, 1.6583123951777]]
```

### Scope

```ts
choleskyBanded(
  [
    [4, 3],
    [1, 0],
  ],
  { lower: true }
); // => [[2, 1.6583123951777], [0.5, 0]]
```

## See Also

[`choSolveBanded`](choSolveBanded.md) solves with the factor, and `chol` factors unstructured matrices.
