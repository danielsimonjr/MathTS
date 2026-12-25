# cho_solve_banded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/cholesky-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/cholesky-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
cho_solve_banded(factor: ChoBandedFactorInput, b: readonly number[] | Float64Array, options?: ChoSolveOptions): number[]
cho_solve_banded(factor: ChoBandedFactorInput, b: readonly (readonly number[])[] | DenseMatrix, options?: ChoSolveOptions): number[][]
cho_solve_banded(factor: ChoBandedFactorInput, b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix, options?: ChoSolveOptions): number[] | number[][]
```

**See Also:** [`choFactor`](choFactor.md) · [`choSolve`](choSolve.md) · [`choSolveBanded`](choSolveBanded.md) · [`cho_factor`](cho_factor.md) · [`cho_solve`](cho_solve.md) · [`cholFlag`](cholFlag.md) · [`choleskyBanded`](choleskyBanded.md) · [`cholesky_banded`](cholesky_banded.md)
<!-- END GENERATED -->

Snake-case spelling of `choSolveBanded`.

## Details

- `cho_solve_banded(factor, b, options?)` is identical to [`choSolveBanded`](choSolveBanded.md); see that page for details.

## Options

- The options of [`choSolveBanded`](choSolveBanded.md) apply unchanged.

## Examples

### Basic Examples

```ts
cho_solve_banded(
  [
    choleskyBanded([
      [0, 1],
      [4, 3],
    ]),
    false,
  ],
  [1, 2]
)[1]; // => 0.6363636363636364
```

## See Also

[`choSolveBanded`](choSolveBanded.md) is the camel-case spelling and [`cholesky_banded`](cholesky_banded.md) the matching factor.
