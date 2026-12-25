# maxRstat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
maxRstat(Z: readonly (readonly number[])[], R: readonly (readonly number[])[], i: number): number[]
```

**See Also:** [`clusterdata`](../a-h/clusterdata.md) · [`cophenet`](../a-h/cophenet.md) · [`cutTree`](../a-h/cutTree.md) · [`dendrogram`](../a-h/dendrogram.md) · [`fcluster`](../a-h/fcluster.md) · [`fclusterdata`](../a-h/fclusterdata.md) · [`inconsistent`](inconsistent.md) · [`isClusterIsomorphic`](isClusterIsomorphic.md)
<!-- END GENERATED -->

Subtree maxima of one column of an inconsistency matrix.

## Details

- `maxRstat(Z, R, i)` matches `scipy.cluster.hierarchy.maxRstat(Z, R, i)`.
- It validates `Z` ([`isValidLinkage`](../i-p/isValidLinkage.md)) and `R` ([`isValidIm`](../i-p/isValidIm.md)), requires the two matrices to have equal row counts, restricts `i` to `0..3`, and returns, for every cluster `n + i` of `Z`, the maximum of `R[.][i]` over that cluster's non-singleton subtree.
- A non-integer `i` throws `TypeError`; an out-of-range `i` throws `RangeError`.

## Examples

### Basic Examples

```ts
const X = [
  [0, 0],
  [0, 2],
  [1, 5],
];
const Z = single(X);
maxRstat(Z, inconsistent(Z, 2), 0); // => [2, 2.58113883008419]
```

## See Also

[`maxinconsts`](../i-p/maxinconsts.md) fixes the column at `3`, and [`maxdists`](../i-p/maxdists.md) reads merge heights instead.
