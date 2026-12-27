# inconsistent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
inconsistent(Z: readonly (readonly number[])[], d?: number): number[][]
```

**See Also:** [`clusterdata`](../a-h/clusterdata.md) · [`cophenet`](../a-h/cophenet.md) · [`cutTree`](../a-h/cutTree.md) · [`dendrogram`](../a-h/dendrogram.md) · [`fcluster`](../a-h/fcluster.md) · [`fclusterdata`](../a-h/fclusterdata.md) · [`isClusterIsomorphic`](isClusterIsomorphic.md) · [`leaders`](leaders.md)
<!-- END GENERATED -->

Inconsistency statistics of every non-singleton link in a linkage matrix.

## Details

- `inconsistent(Z, d?)` matches `scipy.cluster.hierarchy.inconsistent(Z, d=2)`.
- Row `i` of the `(n - 1) x 4` result holds `[mean, std, count, inconsistency]` over the merge heights within depth `d` below cluster `n + i`: the heights' mean, their unbiased standard deviation (`ddof = 1`), the number of links visited, and the inconsistency coefficient `(Z[i][2] - mean) / std`.
- A subtree with one or zero visited links gets `std = 0` and `inconsistency = 0`.
- `d` must be a positive integer; `Z` must be a valid linkage matrix.

## Examples

### Basic Examples

```ts
const Z = single([
  [0, 0],
  [0, 2],
  [5, 0],
  [7, 1],
]);
inconsistent(Z, 2); // => [[2, 0, 1, 0], [2.23606797749979, 0, 1, 0], [3.0786893258332633, 1.6680851454588554, 3, 1.1518061169702607]]
```

## See Also

[`isValidIm`](../i-p/isValidIm.md) validates the result, and [`fcluster`](../a-h/fcluster.md) uses it as the default criterion.
