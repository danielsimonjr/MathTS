# cholesky_banded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/cholesky-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/cholesky-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
cholesky_banded(ab: LinalgMatrixInput, options?: ChoFactorOptions): number[][]
```

**See Also:** [`choFactor`](choFactor.md) · [`choSolve`](choSolve.md) · [`choSolveBanded`](choSolveBanded.md) · [`cho_factor`](cho_factor.md) · [`cho_solve`](cho_solve.md) · [`cho_solve_banded`](cho_solve_banded.md) · [`cholFlag`](cholFlag.md) · [`choleskyBanded`](choleskyBanded.md)
<!-- END GENERATED -->

Snake-case spelling of `choleskyBanded`.

## Details

- `cholesky_banded(ab, options?)` is identical to `choleskyBanded`; see the page [`choleskyBanded`](choleskyBanded.md) for details.

## Options

- The options of [`choleskyBanded`](choleskyBanded.md) apply unchanged.

## Examples

### Basic Examples

```ts
cholesky_banded([
  [0, 1],
  [4, 3],
])[1][0]; // => 2
```

## See Also

[`choleskyBanded`](choleskyBanded.md) is the camel-case spelling and [`cho_solve_banded`](cho_solve_banded.md) the matching solve.
