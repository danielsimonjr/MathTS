# cho_factor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/cholesky-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/cholesky-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
cho_factor(A: LinalgMatrixInput, options?: ChoFactorOptions): ChoFactorResult
```

**See Also:** [`choFactor`](choFactor.md) · [`choSolve`](choSolve.md) · [`choSolveBanded`](choSolveBanded.md) · [`cho_solve`](cho_solve.md) · [`cho_solve_banded`](cho_solve_banded.md) · [`cholFlag`](cholFlag.md) · [`choleskyBanded`](choleskyBanded.md) · [`cholesky_banded`](cholesky_banded.md)
<!-- END GENERATED -->

Snake-case spelling of `choFactor`.

## Details

- `cho_factor(A, options?)` is identical to [`choFactor`](choFactor.md); see that page for details.

## Options

- The options of [`choFactor`](choFactor.md) apply unchanged.

## Examples

### Basic Examples

```ts
Object.keys(
  cho_factor([
    [4, 2],
    [2, 3],
  ])
); // => ['c', 'lower']
```

## See Also

[`choFactor`](choFactor.md) is the camel-case spelling and [`cho_solve`](cho_solve.md) the matching solve.
