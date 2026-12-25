# bandwidth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
bandwidth(A: LinalgMatrixInput | SparseMatrix, type: 'lower' | 'upper'): number
bandwidth(A: LinalgMatrixInput | SparseMatrix): BandwidthResult
```

**See Also:** [`Adjugate`](Adjugate.md) · [`Band`](Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m-n/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](adjugate-2.md) · [`cond1`](../c-1/cond1.md) · [`conde`](../c-1/conde.md)
<!-- END GENERATED -->

Measure the lower and upper half-bandwidth of a matrix.

## Details

- `bandwidth(A, type?)` returns the largest `i-j` (`type: 'lower'`), the largest `j-i` (`type: 'upper'`), or a `{ lower, upper }` object by default, measured over the nonzero entries of `A`.
- A `SparseMatrix` input reads its stored structure; a dense input scans entries directly. A 0 × 0 input returns `{ lower: 0, upper: 0 }`.
- The input must be rectangular and hold only finite entries.

## Options

- None; `type` is a positional argument (`'lower'` or `'upper'`).

## Examples

### Basic Examples

```ts
bandwidth([
  [1, 2, 0],
  [0, 3, 4],
  [0, 0, 5],
]); // => { lower: 0, upper: 1 }
```

### Scope

```ts
bandwidth(
  [
    [1, 0, 0],
    [3, 1, 0],
    [0, 4, 1],
  ],
  'lower'
); // => 1
```

## See Also

[`Band`](Band.md) places values on diagonals and [`spbandwidth`](../s-2/spbandwidth.md) measures the bandwidth of the stored structure of a sparse matrix.
