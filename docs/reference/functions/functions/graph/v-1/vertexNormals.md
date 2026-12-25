# vertexNormals

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/generated-graphs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/generated-graphs.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexNormals(mesh: GraphMeshInput, options: VertexNormalsOptions = {}): [number, number, number][]
```

**See Also:** [`meshConnectivityGraph`](../m-o/meshConnectivityGraph.md) · [`nearestNeighborGraph`](../m-o/nearestNeighborGraph.md) · [`nestGraph`](../m-o/nestGraph.md) · [`relationGraph`](../p-r/relationGraph.md) · [`shortestPathFunction`](../s/shortestPathFunction.md) · [`taggedNestGraph`](../t-u/taggedNestGraph.md)
<!-- END GENERATED -->

Unit normal vectors at the vertices of a surface in space.

## Details

- Takes the weighted mean of the normals of the faces at each vertex, then normalizes it.
- A face `[a, b, c, ...]` has its normal on the side from which the vertices run counterclockwise.
- With area weights the value for triangles is that of the area-weighted vertex normal.
- A vertex without a face, or with normals that cancel, reports `[0, 0, 0]`.

## Examples

### Basic Examples

```ts
vertexNormals({
  vertices: [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
  ],
  faces: [[0, 1, 2]],
}); // => [[0,0,1],[0,0,1],[0,0,1]]
```

## See Also

[`meshConnectivityGraph`](../m-o/meshConnectivityGraph.md), [`graphLayout`](../g-1/graphLayout.md), [`vertexCoordinates`](vertexCoordinates.md).
