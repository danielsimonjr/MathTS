# RankDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/rank-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/rank-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
RankDecomposition(A: readonly (readonly number[])[], options?: RankToleranceOptions): RankDecompositionResult
RankDecomposition(A: ExactMatrixInput, options?: RankToleranceOptions): RankDecompositionResult<ExactMatrixEntry>
```

**See Also:** [`DrazinInverse`](../d/DrazinInverse.md) · [`RangeSpace`](RangeSpace.md)
<!-- END GENERATED -->

Factor a matrix as `C·F` with the rank in between.

## Details

- `RankDecomposition(A, options?)` returns `{ C, F, rank }` with `A = C·F`: `C` holds `rank` columns of a column basis and `F` the matching row-combination factor, from the reduced echelon form (`rank` = the pivot count).
- Exact integer/rational inputs stay exact; float inputs use the rank threshold of `options`.

## Options

- `options.tolerance` sets a relative rank threshold for floating-point data. The default is `max(rows, columns) * 2^-52`. Exact inputs ignore this threshold.

## Examples

### Basic Examples

```ts
const r = RankDecomposition([
  [1, 2],
  [2, 4],
]);
r.rank; // => 1
```

## See Also

[`RangeSpace`](RangeSpace.md) gives just the basis, and [`svd`](../s-2/svd.md) measures the same rank numerically.
