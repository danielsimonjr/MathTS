# relationGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/generated-graphs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/generated-graphs.ts)

**Surfaces:** functions export

**Usage**

```ts
relationGraph<T>(relation: (a: T, b: T) => boolean, values: readonly T[], options: GeneratedGraphOptions<T> = {}): Graph
```

**See Also:** [`meshConnectivityGraph`](../m-o/meshConnectivityGraph.md) · [`nearestNeighborGraph`](../m-o/nearestNeighborGraph.md) · [`nestGraph`](../m-o/nestGraph.md) · [`shortestPathFunction`](../s/shortestPathFunction.md) · [`taggedNestGraph`](../t-u/taggedNestGraph.md) · [`vertexNormals`](../v-1/vertexNormals.md)
<!-- END GENERATED -->

Graph of a relation: an edge wherever the predicate holds.

## Details

- An edge leads from `a` to `b` when `relation(a, b)` is `true`, and a loop appears where `relation(a, a)` holds.
- Equal values become one vertex.
- The graph is undirected when the relation is symmetric on the values and directed otherwise; `options.directed` overrides the choice.
- On the values `1, 2, 3, 4, 6` the divisibility relation gives seven edges.

## Examples

### Basic Examples

```ts
numEdges(relationGraph((a, b) => a !== b && b % a === 0, [1, 2, 3, 4, 6])); // => 7
```

## See Also

[`nestGraph`](../m-o/nestGraph.md), [`taggedNestGraph`](../t-u/taggedNestGraph.md), [`isDirectedGraph`](../i-1/isDirectedGraph.md).
