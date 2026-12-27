# shortestPathTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
shortestPathTree(input: GraphInput, source: GraphNodeRef, targets?: GraphNodeRef | readonly GraphNodeRef[], options: ShortestPathTreeOptions = {}): ShortestPathTreeResult
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md)
<!-- END GENERATED -->

Compute the shortest-path tree rooted at one vertex (MATLAB `shortestpathtree`).

## Details

- Returns `{ tree, distances, predecessors }`: the tree as a graph, the distance to every vertex, and the predecessor of every vertex.
- An unreachable vertex keeps the sentinel `-9999` as its predecessor.
- When `targets` is given, only the edges on shortest paths to those targets stay in the tree.
- `options.directed` and `options.method` select the traversal.

## Examples

### Basic Examples

```ts
const t = shortestPathTree(pathGraph(4), 0);
t.distances; // => [0,1,2,3]
numEdges(t.tree); // => 3
```

### Scope

```ts
const t = shortestPathTree(pathGraph(4), 0);
t.predecessors; // => [-9999,0,1,2]
```

## See Also

[`nearest`](../m-o/nearest.md), [`findPath`](../f-1/findPath.md), [`breadthFirstTree`](../a-b/breadthFirstTree.md).
