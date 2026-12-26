# boundaryMeshRegionQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
boundaryMeshRegionQ(val: unknown): boolean
```

**See Also:** [`affineHalfSpace`](affineHalfSpace.md) · [`affineSpace`](affineSpace.md) · [`annulus`](annulus.md) · [`boundedRegionQ`](boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md) · [`constantRegionQ`](../c/constantRegionQ.md)
<!-- END GENERATED -->

Type guard for boundary mesh regions (Mathematica `BoundaryMeshRegionQ` parity).

## Details

- Returns `true` for the regions produced by `boundaryMesh` and `boundaryDiscretizeRegion`; `false` otherwise.
- A 2-D triangle mesh from `MeshRegion` or `discretizeRegion` is a full mesh region, not a boundary mesh, so the guard returns `false` for it.

## Examples

### Basic Examples

```ts
boundaryMeshRegionQ(boundaryDiscretizeRegion(cuboid([0, 0, 0], [1, 1, 1]))); // => true
boundaryMeshRegionQ(Disk()); // => false
```

## See Also

[`boundaryMesh`](boundaryMesh.md), [`boundaryDiscretizeRegion`](boundaryDiscretizeRegion.md), and [`meshRegionQ`](../m-n/meshRegionQ.md).
