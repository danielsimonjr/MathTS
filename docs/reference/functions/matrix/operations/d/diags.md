# diags

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-construct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-construct.ts)

**Surfaces:** functions export

**Usage**

```ts
diags(diagonals: number | readonly number[] | ReadonlyArray<number | readonly number[]>, offsets?: number | readonly number[], shape?: readonly [number, number]): SparseMatrix
```

**See Also:** [`density`](density.md) · [`nnz`](../n-o/nnz.md) · [`nonzeros`](../n-o/nonzeros.md) · [`spalloc`](../s-1/spalloc.md) · [`sparseBlockDiag`](../s-1/sparseBlockDiag.md) · [`sparseBmat`](../s-1/sparseBmat.md) · [`sparseEye`](../s-2/sparseEye.md) · [`sparseFind`](../s-2/sparseFind.md)
<!-- END GENERATED -->

Build a sparse matrix from diagonals.

## Details

- `diags(diagonals, offsets?, shape?)` builds a `SparseMatrix` from one or more diagonals: `offsets` lists the diagonal indices `k` (positive above the main diagonal), and each matching entry in `diagonals` is a scalar repeated along the diagonal or an array holding the diagonal entries.
- Without `shape`, a single array diagonal of length `L` at offset `k` gives an `L+|k|` square matrix; scalars require an explicit `shape`.
- Duplicate offsets throw, and array diagonals must match the diagonal length exactly.

## Options

- `offsets` — integer or integer array (default `0`).
- `shape` — `[rows, cols]` tuple, required for scalar diagonals.

## Examples

### Basic Examples

```ts
diags([1, 2], 0).toArray(); // => [[1, 0], [0, 2]]
```

### Scope

```ts
diags([[1, 2], 5], [0, 1], [2, 2]).toArray(); // => [[1, 5], [0, 2]]
```

## See Also

[`spdiags`](../s-2/spdiags.md) reads existing diagonals, and [`sparseEye`](../s-1/sparseEye.md) builds the identity.
