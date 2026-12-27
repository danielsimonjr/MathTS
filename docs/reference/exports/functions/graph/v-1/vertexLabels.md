# vertexLabels

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexLabels(input: GraphInput): (string | undefined)[]
```

**See Also:** [`setVertexCoordinates`](../s/setVertexCoordinates.md) · [`setVertexLabels`](../s/setVertexLabels.md) · [`setVertexShape`](../s/setVertexShape.md) · [`setVertexShapeFunction`](../s/setVertexShapeFunction.md) · [`setVertexSize`](../s/setVertexSize.md) · [`setVertexStyle`](../s/setVertexStyle.md) · [`vertexCoordinates`](vertexCoordinates.md) · [`vertexShape`](../v-2/vertexShape.md)
<!-- END GENERATED -->

Labels of the vertices.

## Details

- Returns one label per vertex, and `undefined` for a vertex without a label.
- A label stored on the vertex wins over the graph-wide rule that [`setVertexLabels`](../s/setVertexLabels.md) stores.
- An unnamed vertex without a label reports `undefined`; [`indexGraph`](../i-1/indexGraph.md) can name it instead.

## Examples

### Basic Examples

```ts
vertexLabels(cycleGraph(4)).every((l) => l === undefined); // => true
```

### Scope

```ts
vertexLabels(setVertexLabels(pathGraph(2), 'name')); // => ["0","1"]
```

## See Also

[`setVertexLabels`](../s/setVertexLabels.md), [`edgeLabels`](../e/edgeLabels.md), [`vertexList`](vertexList.md).
