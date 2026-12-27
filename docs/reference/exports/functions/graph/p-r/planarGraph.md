# planarGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/planar-drawing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/planar-drawing.ts)

**Surfaces:** functions export

**Usage**

```ts
planarGraph(input: GraphInput): Graph
```

**See Also:** [`planarFaceList`](planarFaceList.md)
<!-- END GENERATED -->

Planar embedding: the same graph with coordinates whose straight edges do not cross.

## Details

- The integer coordinates come from the shift method of de Fraysseix, Pach and Pollack, and are stored in the vertex attribute `coordinates`.
- Loops and parallel edges stay in the graph and do not affect the drawing.
- `vertexCoordinates` reads the stored points.
- A graph that is not planar throws `RangeError`.

## Examples

### Basic Examples

```ts
numNodes(planarGraph(cycleGraph(4))); // => 4
vertexCoordinates(planarGraph(completeGraph(4))).length; // => 4
```

## See Also

[`planarFaceList`](planarFaceList.md), [`isPlanarGraph`](../i-2/isPlanarGraph.md), [`graphLayout`](../g-1/graphLayout.md).
