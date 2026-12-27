# repairMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-surgery.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-surgery.ts)

**Surfaces:** functions export

**Usage**

```ts
repairMesh(mesh: MeshInput, opts?: RepairMeshOptions): DiscreteMeshRegionObject
```

**See Also:** [`reconstructionMesh`](../r-1/reconstructionMesh.md) · [`remesh`](remesh.md) · [`simplifyMesh`](../s/simplifyMesh.md)
<!-- END GENERATED -->

Repair a mesh's topology (Mathematica `RepairMesh` parity).

## Details

- Merges duplicate vertices, fills boundary holes and fixes inconsistent orientation so the mesh becomes a clean closed manifold where possible.
- Repair is the counterpart of the defect lists of `findMeshDefects`.
- The result is a mesh-family region.

## Examples

### Basic Examples

```ts
repairMesh(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1]))).kind; // => "mesh"
```

## See Also

[`findMeshDefects`](../d-f/findMeshDefects.md), [`remesh`](remesh.md), and [`boundaryMesh`](../a-b/boundaryMesh.md).
