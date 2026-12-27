# minors

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
minors(A: LinalgMatrixInput, k?: number): number[][]
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Compute the minors of a rectangular matrix.

## Details

- `minors(A, k?)` returns the matrix of all `k × k` minors: entry `(i, j)` holds the determinant of the submatrix from row-combination `i` and column-combination `j` (lexicographic order). The default order is `min(m, n) - 1`; order `0` returns the `1 × 1` matrix `[[1]]`.
- `Minors` is the capitalized spelling; the input must be rectangular and finite.

## Options

- `k` — minor order, an integer in `[0, min(m, n)]` (default `min(m, n) - 1`).

## Examples

### Basic Examples

```ts
minors(
  [
    [2, 1],
    [3, 4],
  ],
  2
); // => [[5]]
```

### Scope

```ts
minors(
  [
    [1, 2, 3],
    [4, 5, 6],
  ],
  1
); // => [[1, 2, 3], [4, 5, 6]]
```

## See Also

[`Minors`](Minors.md) is the capitalized spelling, and [`Adjugate`](../a-b/Adjugate.md) arranges cofactors.
