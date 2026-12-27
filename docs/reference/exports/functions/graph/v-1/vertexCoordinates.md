# vertexCoordinates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexCoordinates(input: GraphInput): GraphPoint[]
```

**See Also:** [`setVertexCoordinates`](../s/setVertexCoordinates.md) · [`setVertexLabels`](../s/setVertexLabels.md) · [`setVertexShape`](../s/setVertexShape.md) · [`setVertexShapeFunction`](../s/setVertexShapeFunction.md) · [`setVertexSize`](../s/setVertexSize.md) · [`setVertexStyle`](../s/setVertexStyle.md) · [`vertexLabels`](vertexLabels.md) · [`vertexShape`](../v-2/vertexShape.md)
<!-- END GENERATED -->

Coordinates of the vertices.

## Details

- When every vertex carries stored coordinates, from [`setVertexCoordinates`](../s/setVertexCoordinates.md), `planarGraph` or `morphologicalGraph`, those are the result.
- Otherwise the default [`graphLayout`](../g-1/graphLayout.md) places the vertices, and the stored coordinates of single vertices override it.
- Returns one `[x, y]` point per vertex, in vertex order.

## Examples

### Basic Examples

```ts
vertexCoordinates(cycleGraph(4)).length; // => 4
```

### Scope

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

[`setVertexCoordinates`](../s/setVertexCoordinates.md), [`graphLayout`](../g-1/graphLayout.md), [`vertexLabels`](vertexLabels.md).
