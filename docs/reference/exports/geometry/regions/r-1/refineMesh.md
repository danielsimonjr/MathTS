# refineMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-refinement.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-refinement.ts)

**Surfaces:** functions export

**Usage**

```ts
refineMesh(region: RegionInput, opts?: MeshRefinementOptions): DiscreteMeshRegionObject
```

**See Also:** [`meshQualityGoal`](../m-n/meshQualityGoal.md) · [`meshRefinementFunction`](../m-n/meshRefinementFunction.md)
<!-- END GENERATED -->

Refine a mesh under cell-measure, quality or predicate criteria (Mathematica option `MaxCellMeasure` counterparts).

## Details

- Criteria come from `opts`: a `maxCellMeasure` bound, `meshQualityGoal`, or a `meshRefinementFunction` predicate `(vertices, measure) => boolean`.
- Simplicial cells are bisected conformingly (longest edge), planar solids refine with Ruppert's algorithm, and tetrahedra are smoothed toward the quality goal.
- Mesh inputs keep their cell structure; other bounded regions are meshed from geometry first.

## Examples

### Basic Examples

```ts
refineMesh(boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1])), { maxCellMeasure: 1 }).kind; // => "mesh"
```

## See Also

[`meshQualityGoal`](../m-n/meshQualityGoal.md), [`meshRefinementFunction`](../m-n/meshRefinementFunction.md), and [`maxCellMeasure`](../m-n/maxCellMeasure.md).
