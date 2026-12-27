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

Densify a sparse matrix for a dense solver under an element limit.

## Details

- Returns a `DenseMatrix` for a sparse matrix of this package, or `undefined` for any other input — the structural test does not use `instanceof`, so a second package copy works.
- `rows * cols` above `maxElements` throws a `RangeError` (default limit 4096 x 4096 doubles, about 134 MB), with the count and the limit named.
- Every solver that accepts a `SparseMatrix` routes through this one helper, so the limit lives in one place.

## Examples

### Basic Examples

```ts
(() => {
  const d = densifyForSolver({
    rows: 2,
    cols: 2,
    nnz: 1,
    toDense: () =>
      parallelMatrix([
        [1, 0],
        [0, 0],
      ]),
  });
  return d.constructor.name;
})(); // => 'DenseMatrix'
densifyForSolver(parallelMatrix([[1, 2]])); // => undefined
```

## See Also

[`decompositionInputToDenseMatrix`](decompositionInputToDenseMatrix.md), [`decompositionInputToNestedArray`](decompositionInputToNestedArray.md).
