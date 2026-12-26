# csgRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
csgRegion(operation: CSGOperation, regions: readonly GeometricRegionSpec[]): CSGRegionObject
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](canonicalizeRegion.md) · [`cone`](cone.md) · [`conicHullRegion`](conicHullRegion.md)
<!-- END GENERATED -->

Constructive Solid Geometry (CSG) combination of regions (Mathematica `CSGRegion` parity).

## Details

- Supported operations: `'Union'`, `'Intersection'`, `'Difference'`, `'SymmetricDifference'`.
- Operands are `Region` specifications sharing one embedding dimension; non-`Region` elements throw `TypeError`. The region-primitives family (`cuboid`, `ellipsoid`, `hyperplane`, ...) qualifies; the `RegionObject` family (`Disk`, `Ball`) does not — wrap operands with the primitives you need.
- The result object's `kind` is `'csg'`; the tree is queryable with `csgRegionTree`.
- Membership and distance forward through the operand tree; the measure of a bounded CSG region is a deterministic midpoint-quadrature estimate.

## Examples

### Basic Examples

```ts
csgRegion('Union', [cuboid([0, 0, 0], [1, 1, 1]), cuboid([2, 0, 0], [3, 1, 1])]).kind; // => "csg"
csgRegion('Intersection', [
  cuboid([0, 0, 0], [1, 1, 1]),
  cuboid([0.5, 0.5, 0.5], [2, 2, 2]),
]).measure(); // => 0.125
```

## See Also

[`csgRegionTree`](csgRegionTree.md), [`csgRegionQ`](csgRegionQ.md), and [`RegionUnion`](../r-1/RegionUnion.md).
