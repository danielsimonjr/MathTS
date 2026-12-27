# reconstructionMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-surgery.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-surgery.ts)

**Surfaces:** functions export

**Usage**

```ts
reconstructionMesh(points: readonly (readonly number[])[]): DiscreteMeshRegionObject
```

**See Also:** [`remesh`](../r-2/remesh.md) · [`repairMesh`](../r-2/repairMesh.md) · [`simplifyMesh`](../s/simplifyMesh.md)
<!-- END GENERATED -->

Surface reconstruction from unorganized 3-D point samples (Mathematica `ReconstructionMesh` parity).

## Details

- Builds a surface or curve mesh fitted to the cloud: 2-D clouds give curve meshes, 3-D clouds a closed triangulated surface (crust-style, with hole capping).
- Sample clouds too sparse to separate inside from outside throw `RangeError` (`the samples are too sparse to separate inside from outside`); coplanar 3-D clouds are rejected by the hull.
- The result is a mesh-family region.

## Examples

### Basic Examples

```ts
reconstructionMesh([
  [0, 0],
  [1, 0],
  [2, 0],
  [3, 0],
  [1.5, 1],
]).kind; // => "mesh"
```

## See Also

[`gradientFittedMesh`](../g-h/gradientFittedMesh.md), [`triangulateMesh`](../t-y/triangulateMesh.md), and [`findCurvePath`](../d-f/findCurvePath.md).
