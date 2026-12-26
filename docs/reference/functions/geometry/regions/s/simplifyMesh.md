# simplifyMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-surgery.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-surgery.ts)

**Surfaces:** functions export

**Usage**

```ts
simplifyMesh(mesh: MeshInput, opts?: SimplifyMeshOptions): DiscreteMeshRegionObject
```

**See Also:** [`reconstructionMesh`](../r-1/reconstructionMesh.md) · [`remesh`](../r-2/remesh.md) · [`repairMesh`](../r-2/repairMesh.md)
<!-- END GENERATED -->

Simplify a mesh by quadric error (Mathematica `SimplifyMesh` parity).

## Details

- Edge collapses are ranked by a symmetric quadric error; the option set controls the target (cell count, ratio or error bound).
- A region without its own cells defaults to 200 starting cells.
- The result is a mesh-family region.

## Examples

### Basic Examples

```ts
simplifyMesh(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1]))).kind; // => "mesh"
```

## See Also

[`remesh`](../r-2/remesh.md), [`repairMesh`](../r-2/repairMesh.md), and [`discretizeRegion`](../d-f/discretizeRegion.md).
