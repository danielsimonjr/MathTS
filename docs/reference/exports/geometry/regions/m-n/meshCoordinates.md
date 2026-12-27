# meshCoordinates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-cells.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-cells.ts)

**Surfaces:** functions export

**Usage**

```ts
meshCoordinates(mesh: MeshInput): number[][]
```

**See Also:** [`maxCellMeasure`](maxCellMeasure.md) · [`meshCellCentroid`](meshCellCentroid.md) · [`meshCellCount`](meshCellCount.md) · [`meshCellIndex`](meshCellIndex.md) · [`meshCellMeasure`](meshCellMeasure.md) · [`meshCellQuality`](meshCellQuality.md) · [`meshCells`](meshCells.md) · [`meshPrimitives`](meshPrimitives.md)
<!-- END GENERATED -->

Vertex coordinates of a mesh (Mathematica `MeshCoordinates` parity).

## Details

- Pass a mesh region or polyhedron. Each row represents one vertex, and each column is a coordinate in the embedding space.
- The returned rows are copies. Editing a coordinate in the result leaves the original mesh unchanged.

## Examples

### Basic Examples

```ts
meshCoordinates(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1]))).length; // => 1250
```

### Properties and Relations

Two adjacent squares share two vertices. Check the vertex count before editing the returned coordinates.

```ts
const mesh = arrayMesh([[1, 1]]);
const points = meshCoordinates(mesh);
points.length; // => 6
meshCellCount(mesh, 0); // => 6
points[0][0] = 42;
meshCoordinates(mesh)[0]; // => [0, 0]
```

## See Also

[`meshCells`](meshCells.md), [`meshPrimitives`](meshPrimitives.md), and [`triangulateMesh`](../t-y/triangulateMesh.md).
