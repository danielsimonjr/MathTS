# csgraphConnectedComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/csgraph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/csgraph.ts)

**Surfaces:** functions export

**Usage**

```ts
csgraphConnectedComponents(input: GraphInput, options: CsgraphConnectedComponentsOptions = {}): CsgraphConnectedComponentsResult
```

**See Also:** [`breadthFirstOrder`](../a-b/breadthFirstOrder.md) · [`breadthFirstTree`](../a-b/breadthFirstTree.md) · [`constructDistMatrix`](constructDistMatrix.md) · [`csgraphBellmanFord`](csgraphBellmanFord.md) · [`csgraphShortestPath`](csgraphShortestPath.md) · [`depthFirstOrder`](../d/depthFirstOrder.md) · [`depthFirstTree`](../d/depthFirstTree.md) · [`dijkstra`](../d/dijkstra.md)
<!-- END GENERATED -->

Connected components as `{ nComponents, labels }`, matching `scipy.sparse.csgraph.connected_components`.

## Details

- `labels[v]` is the component of vertex `v`, numbered from `0` in vertex order.
- `options.connection` selects `'weak'` (default) or `'strong'`; `options.directed` overrides the reading of a matrix.
- [`connectedGraphComponents`](connectedGraphComponents.md) returns the components as subgraphs instead of labels.

## Examples

### Basic Examples

```ts
const r = csgraphConnectedComponents(graph({ edges: [{ from: 0, to: 1 }], numNodes: 4 }));
r.nComponents; // => 3
r.labels; // => [0,0,1,2]
```

## See Also

[`connectedGraphComponents`](connectedGraphComponents.md), [`condensation`](condensation.md), [`weaklyConnectedGraphComponents`](../w-y/weaklyConnectedGraphComponents.md).
