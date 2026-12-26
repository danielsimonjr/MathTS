# csgRegionTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
csgRegionTree(reg: GeometricRegionSpec): CSGTreeNode
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](canonicalizeRegion.md) · [`cone`](cone.md) · [`conicHullRegion`](conicHullRegion.md)
<!-- END GENERATED -->

Expression tree of a CSG region (Mathematica `CSGRegionTree` parity).

## Details

- A CSG region renders as `{ op, region, children, depth, nodeCount, leafCount }`; a non-CSG `Region` renders as a leaf node.
- `depth` counts operator levels below the root, `nodeCount` the total nodes, `leafCount` the primitive leaves.
- The tree is data, not a live region: it is safe to traverse and to serialize.

## Examples

### Basic Examples

```ts
const tree = csgRegionTree(
  csgRegion('Union', [cuboid([0, 0, 0], [1, 1, 1]), cuboid([2, 0, 0], [3, 1, 1])])
);
tree.op; // => "Union"
tree.depth; // => 1
tree.leafCount; // => 2
```

### Scope

```ts
const tree = csgRegionTree(
  csgRegion('Union', [cuboid([0, 0, 0], [1, 1, 1]), cuboid([2, 0, 0], [3, 1, 1])])
);
tree.nodeCount; // => 3
```

## See Also

[`csgRegion`](csgRegion.md), [`csgRegionQ`](csgRegionQ.md), and [`regionQ`](../r-2/regionQ.md).
