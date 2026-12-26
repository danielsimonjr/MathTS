# dbscan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/ml/dbscan-knn.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/ml/dbscan-knn.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dbscan(input: number[][], eps: number, minPts: number): number[]
dbscan(input: VectorMatrix, eps: number, minPts: number): OutputMatrix
```

**See Also:** [`knnClassify`](knnClassify.md) · [`knnRegress`](knnRegress.md)
<!-- END GENERATED -->

Density-based clustering (DBSCAN) of row-vector points.

## Details

- A point is a **core point** when its ε-neighborhood, Euclidean distance at most `eps` and including the point itself, holds at least `minPts` members. Clusters grow from core points through density-reachability; a point reached only from a core point's neighborhood but not itself core becomes a **border point** of that cluster.
- The result is one cluster label per point: `0`, `1`, ... for the clusters, in the order their first core point is reached, and `-1` for **noise** (a point never reached).
- The neighbor search is brute force `O(n²)` over Euclidean distances; the library's `kdTree` has no radius query. When the data is large enough for the measured policy, the squared-distance matrix is computed by a WASM kernel instead.
- The input is an `n × d` array of rows. A vector or matrix container (a `matrix()` result of the right shape) is read through its rows and returns the labels in the same container shape.

## Examples

### Basic Examples

```ts
dbscan(
  [
    [0, 0],
    [0.1, 0.1],
    [10, 10],
    [50, 50],
  ],
  1.0,
  2
); // => [0,0,-1,-1]
dbscan(
  [
    [0, 0],
    [0, 1],
    [5, 5],
    [5, 6],
    [100, 0],
  ],
  1.5,
  2
); // => [0,0,1,1,-1]
```

### Possible Issues

The middle point sees both neighbors exactly at the radius and counts itself. The two endpoints join its cluster as border points, while the isolated point remains noise.

```ts
dbscan([[0], [1], [2], [6]], 1, 3); // => [0, 0, 0, -1]
```

## See Also

[`knnClassify`](knnClassify.md) and [`knnRegress`](knnRegress.md) share the same brute-force neighbor search for supervised prediction.
