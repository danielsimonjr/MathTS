# nearestNeighborGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/generated-graphs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/generated-graphs.ts)

**Surfaces:** functions export

**Usage**

```ts
nearestNeighborGraph(points: readonly (number | readonly number[])[], options: NearestNeighborGraphOptions = {}): Graph
```

**See Also:** [`meshConnectivityGraph`](meshConnectivityGraph.md) · [`nestGraph`](nestGraph.md) · [`relationGraph`](../p-r/relationGraph.md) · [`shortestPathFunction`](../s/shortestPathFunction.md) · [`taggedNestGraph`](../t-u/taggedNestGraph.md) · [`vertexNormals`](../v-1/vertexNormals.md)
<!-- END GENERATED -->

Graph that joins every point to its nearest neighbours.

## Details

- One vertex per point, in input order, with the point in `attributes.point`.
- An edge carries the distance as its weight, and equal distances take the lower index first.
- `options` sets the neighbour count, a radius, the metric and the direction.
- Points must share one dimension; numbers are points on a line.

## Examples

### Basic Examples

```ts
nearestNeighborGraph([0, 1, 3]).edges.map((e) => [e.from, e.to]); // => [[0,1],[1,2]]
numNodes(nearestNeighborGraph([0, 1, 3])); // => 3
```

## See Also

[`meshConnectivityGraph`](meshConnectivityGraph.md), [`neighbors`](neighbors.md), [`graphLayout`](../g-1/graphLayout.md).
