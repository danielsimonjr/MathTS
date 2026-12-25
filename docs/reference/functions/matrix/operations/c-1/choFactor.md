# choFactor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/cholesky-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/cholesky-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
choFactor(A: LinalgMatrixInput, options?: ChoFactorOptions): ChoFactorResult
```

**See Also:** [`choSolve`](choSolve.md) · [`choSolveBanded`](choSolveBanded.md) · [`cho_factor`](cho_factor.md) · [`cho_solve`](cho_solve.md) · [`cho_solve_banded`](cho_solve_banded.md) · [`cholFlag`](cholFlag.md) · [`choleskyBanded`](choleskyBanded.md) · [`cholesky_banded`](cholesky_banded.md)
<!-- END GENERATED -->

Compute a triangular factor for later `choSolve` calls.

## Details

- `choFactor(A, options?)` returns `{ c, lower }`, the upper triangular Cholesky factor by default; it reuses the package Cholesky kernel (the `chol` entry of the matrix/bridge category) and stores the triangle argument that [`choSolve`](choSolve.md) needs.
- `options.lower` picks the lower triangle; `options.checkFinite` (default `true`) guards the input.

## Options

- `options.lower` — build the lower factor when `true` (default `false`, upper).
- `options.checkFinite` — reject a non-finite input when `true` (default `true`).

## Examples

### Basic Examples

```ts
choFactor([
  [4, 2],
  [2, 3],
]).c; // => [[2, 1], [0, 1.4142135623730951]]
```

### Scope

```ts
choFactor(
  [
    [4, 2],
    [2, 3],
  ],
  { lower: true }
).c; // => [[2, 0], [1, 1.4142135623730951]]
```

## See Also

[`choSolve`](choSolve.md) solves with the factor, [`cho_factor`](cho_factor.md) is the snake-case spelling, and `chol` in the matrix/bridge category is the full-decomposition entry.
