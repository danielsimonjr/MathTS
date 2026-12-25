# choSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/cholesky-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/cholesky-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
choSolve(factor: ChoFactorInput, b: readonly number[] | Float64Array, options?: ChoSolveOptions): number[]
choSolve(factor: ChoFactorInput, b: readonly (readonly number[])[] | DenseMatrix, options?: ChoSolveOptions): number[][]
choSolve(factor: ChoFactorInput, b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix, options?: ChoSolveOptions): number[] | number[][]
```

**See Also:** [`choFactor`](choFactor.md) · [`choSolveBanded`](choSolveBanded.md) · [`cho_factor`](cho_factor.md) · [`cho_solve`](cho_solve.md) · [`cho_solve_banded`](cho_solve_banded.md) · [`cholFlag`](cholFlag.md) · [`choleskyBanded`](choleskyBanded.md) · [`cholesky_banded`](cholesky_banded.md)
<!-- END GENERATED -->

Solve a linear system from a Cholesky factor.

## Details

- `choSolve(factor, b, options?)` solves `C·x = b` where `factor` is the `{ c, lower }` (or `[c, lower]`) result of [`choFactor`](choFactor.md): forward substitution through the stored triangle and back substitution against its transpose.
- `b` may be a vector (or a matrix with one right-hand side per column); the return shape matches `b`.
- The factor must be square and (by default) finite; a zero diagonal entry throws.

## Options

- `options.checkFinite` — reject non-finite factor or right-hand-side values when `true` (default `true`).

## Examples

### Basic Examples

```ts
const f = choFactor([
  [4, 2],
  [2, 3],
]);
choSolve(f, [1, 2]); // => [-0.125, 0.75]
```

## See Also

[`choFactor`](choFactor.md) builds the factor, [`cho_solve`](cho_solve.md) is the snake-case spelling, and [`lstsq`](../j-l/lstsq.md) handles rectangular systems.
