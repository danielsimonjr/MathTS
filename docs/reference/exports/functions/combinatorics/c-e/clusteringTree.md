# clusteringTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/discrete-algorithms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/discrete-algorithms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
clusteringTree(data: readonly number[] | readonly (readonly number[])[], options?: ClusteringTreeOptions): ClusteringTreeResult
```

**See Also:** [`axiomaticTheory`](../a-b/axiomaticTheory.md) · [`findEquationalProof`](../f-g/findEquationalProof.md) · [`findShortestTour`](../f-g/findShortestTour.md) · [`generateSymmetricKey`](../f-g/generateSymmetricKey.md) · [`substitutionSystem`](../s-u/substitutionSystem.md)
<!-- END GENERATED -->

Build a hierarchical agglomerative clustering tree from observations.

## Details

- `clusteringTree(data)` accepts scalars or equal-length feature vectors and returns a dendrogram with `.root`, `.merges`, and `.cut(k)`.
- Linkage can be `single`, `complete`, `average` (default), `ward`, or `centroid`; Ward and centroid require the Euclidean metric.
- `.cut(k)` returns the `k` flat clusters as sorted index lists.

## Examples

### Basic Examples

```ts
clusteringTree([0, 1, 10, 11]).cut(2); // => [[0, 1], [2, 3]]
clusteringTree([0, 1, 10, 11]).linkage; // => "average"
```

### Scope

```ts
clusteringTree([0, 1, 10, 11], { linkage: 'single' }).cut(2); // => [[0, 1], [2, 3]]
clusteringTree([0, 1, 10, 11]).merges.length; // => 3
```

## See Also

[`findShortestTour`](../f-g/findShortestTour.md) for another point-set optimization and [`groupings`](../f-g/groupings.md) for other tree structures.
