# boundaryDiscretizeRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
boundaryDiscretizeRegion(reg: GeometricRegionSpec, opts?: RegionDiscretizeOptions): BoundaryMeshRegionObject
```

**See Also:** [`adjacentMeshCells`](adjacentMeshCells.md) · [`arrayMesh`](arrayMesh.md) · [`augmentedPolyhedron`](augmentedPolyhedron.md) · [`beveledPolyhedron`](beveledPolyhedron.md) · [`boundaryMesh`](boundaryMesh.md) · [`canonicalizePolyhedron`](../c/canonicalizePolyhedron.md) · [`concaveHullMesh`](../c/concaveHullMesh.md) · [`connectedMeshComponents`](../c/connectedMeshComponents.md)
<!-- END GENERATED -->

Discretize the boundary of a region into a surface `BoundaryMeshRegion` (Mathematica `BoundaryDiscretizeRegion` parity).

## Details

- The boundary of a 2-D region consists of edges. For a 3-D solid, the result contains faces. The boundary mesh has one fewer dimension than the solid.
- Existing polygon edges and polyhedron faces can be used directly. A cuboid, for example, has six quadrilateral boundary faces.
- `opts.resolution` controls sampling where needed. Supply an integer from `3` through `512`. The default is `32` in two dimensions and `16` in three.

## Examples

### Basic Examples

```ts
boundaryDiscretizeRegion(cuboid([0, 0, 0], [1, 1, 1])).kind; // => "boundaryMesh"
meshCellCount(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [2, 1, 1]))); // => [1250, 2496, 1248]
```

### Options

Compare vertex counts at two resolutions for the same curved surface.

```ts
const sphere = ellipsoid([0, 0, 0], [1, 1, 1]);
const coarse = boundaryDiscretizeRegion(sphere, { resolution: 4 });
const fine = boundaryDiscretizeRegion(sphere, { resolution: 8 });
meshCellCount(coarse, 0) < meshCellCount(fine, 0); // => true
```

## See Also

[`discretizeRegion`](../d-f/discretizeRegion.md), [`boundaryMesh`](boundaryMesh.md), and [`boundaryMeshRegionQ`](boundaryMeshRegionQ.md).
