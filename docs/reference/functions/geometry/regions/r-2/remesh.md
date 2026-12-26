# remesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-surgery.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-surgery.ts)

**Surfaces:** functions export

**Usage**

```ts
remesh(region: RegionInput, opts?: MeshRefinementOptions): DiscreteMeshRegionObject
```

**See Also:** [`reconstructionMesh`](../r-1/reconstructionMesh.md) · [`repairMesh`](repairMesh.md) · [`simplifyMesh`](../s/simplifyMesh.md)
<!-- END GENERATED -->

Isotropic remeshing of a mesh (Mathematica `Remesh` parity).

## Details

- Splits long edges, collapses short edges and relocates interior vertices toward their neighbours for uniform sizing; refinement options pass through.
- Mesh inputs keep their topology; plain bounded regions are meshed first.
- The result is a mesh-family region.

## Examples

### Basic Examples

```ts
remesh(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1]))).kind; // => "mesh"
```

## See Also

[`simplifyMesh`](../s/simplifyMesh.md), [`repairMesh`](repairMesh.md), and [`refineMesh`](../r-1/refineMesh.md).
