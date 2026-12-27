# meshRefinementFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/mesh-refinement.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/mesh-refinement.ts)

**Surfaces:** functions export

**Usage**

```ts
meshRefinementFunction(mesh: RegionInput, refine: (vertices: number[][], measure: number) => boolean, opts?: Omit<MeshRefinementOptions, 'meshRefinementFunction'>): DiscreteMeshRegionObject
```

**See Also:** [`meshQualityGoal`](meshQualityGoal.md) · [`refineMesh`](../r-1/refineMesh.md)
<!-- END GENERATED -->

Refine where a predicate asks for it (Mathematica option `MeshRefinementFunction` counterpart).

## Details

- The predicate receives a cell's vertices and measure and returns `true` to refine that cell.
- Refinement is conforming bisection; further options pass through `refineMesh`.

## Examples

### Basic Examples

```ts
meshRefinementFunction(
  boundaryDiscretizeRegion(ellipsoid([0, 0, 0], [1, 1, 1])),
  (pts, ms) => ms > 0.1
).kind; // => "mesh"
```

## See Also

[`refineMesh`](../r-1/refineMesh.md), [`meshQualityGoal`](meshQualityGoal.md), and [`meshCellMeasure`](meshCellMeasure.md).
