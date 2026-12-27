# meshQualityGoal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-refinement.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-refinement.ts)

**Surfaces:** functions export

**Usage**

```ts
meshQualityGoal(mesh: RegionInput, goal: number, opts?: Omit<MeshRefinementOptions, 'meshQualityGoal'>): DiscreteMeshRegionObject
```

**See Also:** [`meshRefinementFunction`](meshRefinementFunction.md) · [`refineMesh`](../r-1/refineMesh.md)
<!-- END GENERATED -->

Refine until every cell reaches a quality goal (Mathematica option `MeshQualityGoal` counterpart).

## Details

- `goal` is the smallest allowed `meshCellQuality` in `[0, 1)`; cells below it are bisected (and tetrahedra smoothed) until they qualify.
- Sharp input corners may not reach the goal; the call says so, see `refineMesh` for the failure contract.

## Examples

### Basic Examples

```ts
meshQualityGoal(
  arrayMesh([
    [1, 0],
    [0, 1],
  ]),
  0.1
).kind; // => "mesh"
```

## See Also

[`meshCellQuality`](meshCellQuality.md), [`refineMesh`](../r-1/refineMesh.md), and [`findMeshDefects`](../d-f/findMeshDefects.md).
