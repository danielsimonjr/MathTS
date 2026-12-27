# planarFaceList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/planar-drawing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/planar-drawing.ts)

**Surfaces:** functions export

**Usage**

```ts
planarFaceList(input: GraphInput): number[][]
```

**See Also:** [`planarGraph`](planarGraph.md)
<!-- END GENERATED -->

The faces of a planar graph in one planar embedding.

## Details

- Each face is the vertex list of a walk around it, and a walk crosses a bridge twice, so a vertex can repeat.
- A connected graph with `n` vertices and `m` edges has `m - n + 2` faces, the outer one included.
- Loops and parallel edges are ignored, and a graph that is not 3-connected may have several embeddings with different faces.
- A graph without edges reports `[[]]` and a graph without vertices reports `[]`; a non-planar graph throws `RangeError`.

## Examples

### Basic Examples

```ts
planarFaceList(cycleGraph(3)).length; // => 2
planarFaceList(cycleGraph(3)); // => [[0,1,2],[0,2,1]]
```

## See Also

[`planarGraph`](planarGraph.md), [`dualPlanarGraph`](../d/dualPlanarGraph.md), [`isPlanarGraph`](../i-2/isPlanarGraph.md).
