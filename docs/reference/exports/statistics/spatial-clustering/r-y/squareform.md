# squareform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
squareform(X: DistanceVector, force?: 'no' | 'tomatrix', checks?: boolean): number[][]
squareform(X: readonly (readonly number[])[], force?: 'no' | 'tovector', checks?: boolean): number[]
squareform(X: DistanceVector | readonly (readonly number[])[], force?: SquareformForce, checks?: boolean): number[] | number[][]
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Converts a condensed distance vector to a square matrix, or the other way.

## Details

- `squareform(X, force?, checks?)` matches `scipy.spatial.distance.squareform(X, force='no', checks=True)` and MATLAB `squareform`.
- A 1-D vector of length `n * (n - 1) / 2` becomes the symmetric `n x n` matrix with zero diagonal; a 2-D square matrix becomes the vector of upper-triangular entries in row-major order. The empty vector maps to the `1 x 1` zero matrix, and a `1 x 1` matrix maps to the empty vector.
- `force` pins the expected direction (`'tomatrix'` or `'tovector'`) and rejects the wrong shape with `RangeError`;
- With `checks` on (the default), a 2-D input must be symmetric with zero diagonal (`isValidDm` with `tol = 0`); a failing check throws.

## Examples

### Basic Examples

```ts
squareform([1, 2, 3]); // => [[0, 1, 2], [1, 0, 3], [2, 3, 0]]
squareform([
  [0, 1],
  [1, 0],
]); // => [1]
squareform([1, 2, 3], 'tomatrix'); // => [[0, 1, 2], [1, 0, 3], [2, 3, 0]]
```

## See Also

[`pdist`](../i-p/pdist.md) produces the condensed form and [`isValidDm`](../i-p/isValidDm.md) validates it.
