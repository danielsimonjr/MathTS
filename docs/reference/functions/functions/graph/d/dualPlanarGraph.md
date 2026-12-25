# dualPlanarGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/planarity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/planarity.ts)

**Surfaces:** functions export

**Usage**

```ts
dualPlanarGraph(input: GraphInput): Graph
```

**See Also:** [`isPlanarGraph`](../i-2/isPlanarGraph.md)
<!-- END GENERATED -->

Combinatorial dual of a planar graph.

## Details

- Computes a planar embedding and traces every face with the half-edge rotation system; each face becomes a vertex carrying `attributes.face`, the boundary vertices.
- Each edge of the input becomes an edge joining the two faces on its sides; a bridge becomes a self-loop and a repeated boundary gives a parallel edge.
- A non-planar input throws `RangeError`.
- The empty graph returns the empty graph.

## Examples

### Basic Examples

```ts
const d = dualPlanarGraph(pathGraph(3));
numNodes(d); // => 1
numEdges(d); // => 2
```

## See Also

[`isPlanarGraph`](../i-2/isPlanarGraph.md), [`planarFaceList`](../p-r/planarFaceList.md), [`planarGraph`](../p-r/planarGraph.md).
