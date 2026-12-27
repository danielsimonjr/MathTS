# setVertexSize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
setVertexSize(input: GraphInput, size: VertexSizeSpec): Graph
setVertexSize(input: GraphInput, vertices: GraphNodeRef | readonly GraphNodeRef[], size: VertexSizeSpec): Graph
setVertexSize(input: GraphInput, first: VertexSizeSpec | GraphNodeRef | readonly GraphNodeRef[], size?: VertexSizeSpec): Graph
```

**See Also:** [`setVertexCoordinates`](setVertexCoordinates.md) · [`setVertexLabels`](setVertexLabels.md) · [`setVertexShape`](setVertexShape.md) · [`setVertexShapeFunction`](setVertexShapeFunction.md) · [`setVertexStyle`](setVertexStyle.md) · [`vertexCoordinates`](../v-1/vertexCoordinates.md) · [`vertexLabels`](../v-1/vertexLabels.md) · [`vertexShape`](../v-2/vertexShape.md)
<!-- END GENERATED -->

Return a new graph with a vertex size.

## Details

- `setVertexSize(g, size)` sets the size of every vertex, and the three-argument form sets it for some of them.
- The size is a fraction of the shortest distance between two vertices.
- A vertex without a stored size reports `undefined`.

## Examples

### Basic Examples

```ts
numNodes(setVertexSize(cycleGraph(4), 0.1)); // => 4
```

## See Also

[`vertexSize`](../v-2/vertexSize.md), [`setVertexShape`](setVertexShape.md), [`setVertexStyle`](setVertexStyle.md).
