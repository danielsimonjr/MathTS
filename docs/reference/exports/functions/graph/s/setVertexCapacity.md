# setVertexCapacity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
setVertexCapacity(input: GraphInput, capacities: readonly number[]): Graph
setVertexCapacity(input: GraphInput, vertex: GraphNodeRef, capacity: number): Graph
setVertexCapacity(input: GraphInput, vertexOrCapacities: GraphNodeRef | readonly number[], capacity?: number): Graph
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexWeight`](setVertexWeight.md) · [`vertexAdd`](../v-1/vertexAdd.md) · [`vertexCapacity`](../v-1/vertexCapacity.md) · [`vertexContract`](../v-1/vertexContract.md)
<!-- END GENERATED -->

Return a new graph with vertex capacities.

## Details

- `setVertexCapacity(g, capacities)` replaces every capacity in vertex order, and `setVertexCapacity(g, vertex, capacity)` sets one.
- A capacity of `Infinity` means no limit.
- The capacity is stored in the vertex attribute `capacity` and read back by [`vertexCapacity`](../v-1/vertexCapacity.md).

## Examples

### Basic Examples

```ts
numNodes(setVertexCapacity(cycleGraph(4), [1, 1, 1, 1])); // => 4
```

### Scope

```ts
vertexCapacity(setVertexCapacity(cycleGraph(4), 0, 3), 0); // => 3
```

## See Also

[`vertexCapacity`](../v-1/vertexCapacity.md), [`setVertexWeight`](setVertexWeight.md), [`setEdgeCapacity`](setEdgeCapacity.md).
