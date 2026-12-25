# nearest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
nearest(input: GraphInput, source: GraphNodeRef, maxDist: number, options: ShortestPathTreeOptions = {}): NearestResult
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md)
<!-- END GENERATED -->

Find the vertices within a distance limit of one vertex (MATLAB `nearest`).

## Details

- Returns `{ nodes, distances }`, sorted by ascending distance and then by vertex index.
- The source vertex itself is excluded from both arrays.
- `maxDist` must be a non-negative number and may be `Infinity`; a negative or `NaN` value throws `RangeError`.
- `options.directed` and `options.method` select the traversal.

## Examples

### Basic Examples

```ts
const n = nearest(pathGraph(5), 0, 2);
n.nodes; // => [1,2]
n.distances; // => [1,2]
```

## See Also

[`shortestPathTree`](../s/shortestPathTree.md), [`findPath`](../f-1/findPath.md), [`neighborhoodGraph`](neighborhoodGraph.md).
