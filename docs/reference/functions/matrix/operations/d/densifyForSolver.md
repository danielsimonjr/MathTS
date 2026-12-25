# densifyForSolver

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/densify.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/densify.ts)

**Surfaces:** package root

**Usage**

```ts
densifyForSolver(input: unknown, options?: DensifyOptions): DenseMatrix | undefined
```

<!-- END GENERATED -->

Densify a sparse matrix of this package for a dense solver.

## Details

- `densifyForSolver(input)` converts a matrix-package `SparseMatrix` to a `DenseMatrix` and returns `undefined` for every other input, so every dense solver that reads sparse input calls this one helper and no solver carries its own type test.
- The test is structural (`rows`, `cols`, `nnz`, `toDense`), so a `SparseMatrix` from a second loaded copy of the package still converts.
- `rows · cols` may not exceed `options.maxElements` (default `4096 · 4096`, about 134 MB of doubles): a larger sparse input throws a `RangeError` instead of exhausting memory.

## Options

- `options.maxElements` — the largest `rows · cols` to densify (default `4096 · 4096`).

## Examples

### Basic Examples

```ts
densifyForSolver(
  tocsr([
    [1, 0],
    [0, 2],
  ])
).toArray(); // => [[1, 0], [0, 2]]
densifyForSolver([[1, 0]]); // => undefined
```

## See Also

[`decompositionInputToDenseMatrix`](decompositionInputToDenseMatrix.md) sends every accepted sparse shape through this helper.
