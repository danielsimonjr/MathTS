# cholFlag

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/cholesky-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/cholesky-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
cholFlag(A: LinalgMatrixInput, triangle?: CholeskyTriangle): CholFlagResult
```

**See Also:** [`choFactor`](choFactor.md) · [`choSolve`](choSolve.md) · [`choSolveBanded`](choSolveBanded.md) · [`cho_factor`](cho_factor.md) · [`cho_solve`](cho_solve.md) · [`cho_solve_banded`](cho_solve_banded.md) · [`choleskyBanded`](choleskyBanded.md) · [`cholesky_banded`](cholesky_banded.md)
<!-- END GENERATED -->

Compute a Cholesky factor and report the first non-positive pivot.

## Details

- `cholFlag(A, triangle?)` runs the Cholesky factorization and returns `{ factor, flag, R, L }`: `flag` is `0` when every leading principal minor is positive, or the 1-based index of the first failing pivot.
- On failure the factor is truncated to the size before the failing pivot, so `flag = k` returns the `(k-1) × (k-1)` factor of the positive-definite leading block.
- The factor reads from `factor` and also from `R` (default) or `L` (with `triangle: 'lower'`); the unused alias slot holds `undefined`.

## Options

- `triangle` — `'upper'` (default) or `'lower'` triangle.

## Examples

### Basic Examples

```ts
cholFlag([
  [4, 2],
  [2, 3],
]).flag; // => 0
cholFlag([
  [4, 2],
  [2, 3],
]).R; // => [[2, 1], [0, 1.4142135623730951]]
```

### Properties & Relations

```ts
cholFlag([
  [1, 2],
  [2, 1],
]).flag; // => 2
```

## See Also

`chol` in the matrix/bridge category throws instead of reporting, and [`choleskyBatched`](choleskyBatched.md) factors stacks of matrices.
