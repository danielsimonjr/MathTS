# Band

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
Band<T = number>(start: readonly [number, number], values: T | readonly T[] | readonly (readonly T[])[], shape: readonly [number, number], background?: T): T[][]
Band<T = number>(start: readonly [number, number], values: T | readonly T[] | readonly (readonly T[])[]): BandSpec<T>
```

**See Also:** [`Adjugate`](Adjugate.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m-n/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](adjugate-2.md) · [`bandwidth`](bandwidth.md) · [`cond1`](../c-1/cond1.md) · [`conde`](../c-1/conde.md)
<!-- END GENERATED -->

Place a value, vector, sequence of blocks, or single block along a matrix diagonal.

## Details

- `Band(start, values, shape, background?)` returns a `shape[0] × shape[1]` matrix filled with `background` (default `0`) and the values placed down the diagonal that starts at `start = [row, col]`.
- A scalar `values` repeats down the diagonal; a 1-D vector places each entry once; a single 2-D block tiles along the diagonal while it fits; an array of 2-D blocks places them end to end.
- The two-argument form `Band(start, values)` without `shape` returns a `BandSpec` descriptor `{ kind: 'Band', start, values }` for the symbolic-array algebra, not a matrix.
- `start` must be a pair of non-negative integers, and `shape` a pair of non-negative integers.

## Options

- None.

## Examples

### Basic Examples

```ts
Band([0, 0], 5, [3, 3]); // => [[5, 0, 0], [0, 5, 0], [0, 0, 5]]
```

### Scope

```ts
Band([0, 1], [10, 20], [3, 3]); // => [[0, 10, 0], [0, 0, 20], [0, 0, 0]]
```

```ts
Band(
  [0, 0],
  [
    [1, 2],
    [3, 4],
  ],
  [4, 4]
); // => [[1, 2, 0, 0], [3, 4, 0, 0], [0, 0, 1, 2], [0, 0, 3, 4]]
```

## See Also

[`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) tests diagonality, [`bandwidth`](bandwidth.md) measures band structure, and [`spdiags`](../s-2/spdiags.md) builds indexed diagonals of a sparse matrix.
