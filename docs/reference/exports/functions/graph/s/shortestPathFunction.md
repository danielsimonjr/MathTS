# shortestPathFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/generated-graphs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/generated-graphs.ts)

**Surfaces:** functions export

**Usage**

```ts
shortestPathFunction(input: GraphInput, options: ShortestPathFunctionOptions = {}): ShortestPathFunction
```

**See Also:** [`meshConnectivityGraph`](../m-o/meshConnectivityGraph.md) · [`nearestNeighborGraph`](../m-o/nearestNeighborGraph.md) · [`nestGraph`](../m-o/nestGraph.md) · [`relationGraph`](../p-r/relationGraph.md) · [`taggedNestGraph`](../t-u/taggedNestGraph.md) · [`vertexNormals`](../v-1/vertexNormals.md)
<!-- END GENERATED -->

A function that gives the shortest path and distance between any two vertices.

## Details

- All distances are computed once, so each later call is a lookup; the function carries a `distance(s, t)` method.
- Negative weights are allowed as long as no negative cycle exists, and an edge of weight `0` is refused.
- Returns the vertex list of the path, so `path(0, 2)` on a five-cycle is `[0, 1, 2]`.
- A negative cycle throws `RangeError`.

## Examples

### Basic Examples

```ts
const path = shortestPathFunction(cycleGraph(5));
path(0, 2); // => [0,1,2]
path.distance(0, 2); // => 2
```

## See Also

[`findPath`](../f-1/findPath.md), [`shortestPathTree`](shortestPathTree.md), [`dijkstra`](../d/dijkstra.md).
