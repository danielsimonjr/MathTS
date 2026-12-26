# RangeSpace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/rank-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/rank-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
RangeSpace(A: readonly (readonly number[])[], options?: RankToleranceOptions): number[][]
RangeSpace(A: ExactMatrixInput, options?: RankToleranceOptions): ExactMatrixEntry[][]
```

**See Also:** [`DrazinInverse`](../d/DrazinInverse.md) · [`RankDecomposition`](RankDecomposition.md)
<!-- END GENERATED -->

Orthonormal basis of the column space (range) of a matrix.

## Details

- `RangeSpace(A, options?)` returns a basis of `range(A)` as a list of columns: exact integer/rational inputs go through the reduced echelon form (giving pivot columns), float inputs through the SVD with the rank threshold, complex inputs through an orthonormalized pivot-column set.
- The tolerance follows `options` (`RankToleranceOptions`, relative to the largest singular value by default).

## Options

- `options.tolerance` sets a relative rank threshold for floating-point data. The default is `max(rows, columns) * 2^-52`. Exact inputs ignore this threshold.

## Examples

### Basic Examples

```ts
RangeSpace([
  [1, 0],
  [1, 0],
]).length; // => 1
```

## See Also

[`RankDecomposition`](RankDecomposition.md) factors the matrix instead, and `null`-space routines in `functions` give the complementary space.
