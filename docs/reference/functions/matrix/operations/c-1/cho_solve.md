# cho_solve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/cholesky-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/cholesky-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
cho_solve(factor: ChoFactorInput, b: readonly number[] | Float64Array, options?: ChoSolveOptions): number[]
cho_solve(factor: ChoFactorInput, b: readonly (readonly number[])[] | DenseMatrix, options?: ChoSolveOptions): number[][]
cho_solve(factor: ChoFactorInput, b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix, options?: ChoSolveOptions): number[] | number[][]
```

**See Also:** [`choFactor`](choFactor.md) · [`choSolve`](choSolve.md) · [`choSolveBanded`](choSolveBanded.md) · [`cho_factor`](cho_factor.md) · [`cho_solve_banded`](cho_solve_banded.md) · [`cholFlag`](cholFlag.md) · [`choleskyBanded`](choleskyBanded.md) · [`cholesky_banded`](cholesky_banded.md)
<!-- END GENERATED -->

Snake-case spelling of `choSolve`.

## Details

- `cho_solve(factor, b, options?)` is identical to [`choSolve`](choSolve.md); see that page for details.

## Options

- The options of [`choSolve`](choSolve.md) apply unchanged.

## Examples

### Basic Examples

```ts
cho_solve(
  [
    [
      [2, 0],
      [0, 2],
    ],
    false,
  ],
  [4, 6]
); // => [1, 1.5]
```

## See Also

[`choSolve`](choSolve.md) is the camel-case spelling and [`cho_factor`](cho_factor.md) the matching factor.
