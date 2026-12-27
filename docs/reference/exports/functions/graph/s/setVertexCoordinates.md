# setVertexCoordinates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
setVertexCoordinates(input: GraphInput, coordinates: readonly (readonly [number, number])[] | GraphLayoutOptions): Graph
setVertexCoordinates(input: GraphInput, vertex: GraphNodeRef, coordinates: readonly [number, number]): Graph
setVertexCoordinates(input: GraphInput, coordinates: readonly (readonly [number, number])[] | GraphLayoutOptions | GraphNodeRef, point?: readonly [number, number]): Graph
```

**See Also:** [`setVertexLabels`](setVertexLabels.md) · [`setVertexShape`](setVertexShape.md) · [`setVertexShapeFunction`](setVertexShapeFunction.md) · [`setVertexSize`](setVertexSize.md) · [`setVertexStyle`](setVertexStyle.md) · [`vertexCoordinates`](../v-1/vertexCoordinates.md) · [`vertexLabels`](../v-1/vertexLabels.md) · [`vertexShape`](../v-2/vertexShape.md)
<!-- END GENERATED -->

Return a new graph with vertex coordinates.

## Details

- `setVertexCoordinates(g, points)` gives one `[x, y]` point per vertex.
- `setVertexCoordinates(g, options)` runs [`graphLayout`](../g-1/graphLayout.md) with those options and stores its result.
- `setVertexCoordinates(g, vertex, point)` sets one vertex.
- [`vertexCoordinates`](../v-1/vertexCoordinates.md) reads the stored points.

## Examples

### Basic Examples

```ts
const g = setVertexCoordinates(cycleGraph(4), [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]);
vertexCoordinates(g); // => [[0,0],[1,0],[1,1],[0,1]]
```

## See Also

[`vertexCoordinates`](../v-1/vertexCoordinates.md), [`graphLayout`](../g-1/graphLayout.md), [`setVertexSize`](setVertexSize.md).
