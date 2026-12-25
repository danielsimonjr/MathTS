# meshConnectivityGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/generated-graphs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/generated-graphs.ts)

**Surfaces:** functions export

**Usage**

```ts
meshConnectivityGraph(mesh: GraphMeshInput, dimension: 0 | 1 | 2 | 3 = 0): Graph
```

**See Also:** [`nearestNeighborGraph`](nearestNeighborGraph.md) · [`nestGraph`](nestGraph.md) · [`relationGraph`](../p-r/relationGraph.md) · [`shortestPathFunction`](../s/shortestPathFunction.md) · [`taggedNestGraph`](../t-u/taggedNestGraph.md) · [`vertexNormals`](../v-1/vertexNormals.md)
<!-- END GENERATED -->

Connectivity graph of the cells of a mesh.

## Details

- For dimension `0` the vertices are the points of the mesh, joined when a line of the mesh joins them.
- For dimension `d >= 1` the vertices are the cells of dimension `d`, joined when they share a cell of dimension `d - 1`.
- A vertex carries the point indices of its cell in `attributes.cell`.
- A dimension other than `0`, `1`, `2` or `3` throws `RangeError`.

## Examples

### Basic Examples

```ts
numNodes(
  meshConnectivityGraph({
    vertices: [
      [0, 0],
      [1, 0],
      [0, 1],
    ],
    faces: [[0, 1, 2]],
  })
); // => 3
```

## See Also

[`nearestNeighborGraph`](nearestNeighborGraph.md), [`graphLayout`](../g-1/graphLayout.md), [`vertexNormals`](../v-1/vertexNormals.md).
