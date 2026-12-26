# DrazinInverse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/rank-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/rank-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
DrazinInverse(A: readonly (readonly number[])[], options?: RankToleranceOptions): number[][]
DrazinInverse(A: ExactMatrixInput, options?: RankToleranceOptions): ExactMatrixEntry[][]
```

**See Also:** [`RangeSpace`](../q-r/RangeSpace.md) · [`RankDecomposition`](../q-r/RankDecomposition.md)
<!-- END GENERATED -->

Compute the Drazin inverse of a matrix.

## Details

- `DrazinInverse(A, options?)` returns the Drazin inverse `A^D`: the unique matrix `X` with `A·X = X·A`, `X·A·X = X`, and `A^(k+1)·X = A^k` for the index `k` of `A`. On the core-nonzero part it acts as the plain inverse; on the nilpotent part it is `0`.
- The implementation runs through the exact/complex field chosen by the input: integer and rational inputs factor exactly (Fraction entries), float inputs give float entries.
- Singular matrices with nonzero eigenvalues still return a finite result.

## Options

- `options.tolerance` sets a relative rank threshold for floating-point data. The default is `max(rows, columns) * 2^-52`. Exact inputs ignore this threshold.

## Examples

### Basic Examples

```ts
DrazinInverse([
  [2, 0],
  [0, 0],
]); // => [[0.5, 0], [0, 0]]
```

### Properties and Relations

```ts
DrazinInverse([
  [0, 1],
  [0, 0],
]); // => [[0, 0], [0, 0]]
```

## See Also

[`coreNilpotentDecomposition`](../c-2/coreNilpotentDecomposition-2.md) exposes the split, and [`inv`](../../../functions/factories/i-l/inv.md) in the bridge category requires invertibility.
