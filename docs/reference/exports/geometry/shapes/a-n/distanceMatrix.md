# distanceMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/distance-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/distance-matrix.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function distanceMatrix(pointsInput: NativeMatrixInput<number[][]>): Promise<number[][]>;
```

<!-- END GENERATED -->

All-pairs Euclidean distance matrix of a point set.

## Details

- Returns the symmetric `n × n` matrix whose entry `(i, j)` is the Euclidean distance between point `i` and point `j`; the diagonal is `0`.
- Works on any common dimensionality; all input points must share the same length.
- Rows are independent, so large point sets run across the worker pool; the cut is the `distanceMatrix` entry of `DEFAULT_THRESHOLD_BY_OP` (`50,000` versus `n·n` distances). Small sets — or an uninitialized pool — compute sequentially.
- The function is asynchronous: await the returned promise.

## Examples

### Basic Examples

Compute the distances between the vertices of a right triangle.

```ts
const distances = await distanceMatrix([
  [0, 0],
  [3, 0],
  [0, 4],
]);
distances; // => [[0, 3, 4], [3, 0, 5], [4, 5, 0]]
```

## See Also

[`distanceND`](distanceND.md) computes one pair; [`nearestNeighbor`](nearestNeighbor.md) and [`kdTreeKNN`](../../hulls-tessellation/a-v/kdTreeKNN.md) trade the full matrix for nearest-point queries.
