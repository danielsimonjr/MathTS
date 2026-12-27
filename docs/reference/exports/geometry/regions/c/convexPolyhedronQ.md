# convexPolyhedronQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/meshes-polyhedra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/meshes-polyhedra.ts)

**Surfaces:** functions export

**Usage**

```ts
convexPolyhedronQ(poly: SolidPolyhedronRegionObject | { readonly vertices: readonly (readonly number[])[]; readonly faces: readonly (readonly number[])[]; }, tol?: number): boolean
```

**See Also:** [`adjacentMeshCells`](../a-b/adjacentMeshCells.md) · [`arrayMesh`](../a-b/arrayMesh.md) · [`augmentedPolyhedron`](../a-b/augmentedPolyhedron.md) · [`beveledPolyhedron`](../a-b/beveledPolyhedron.md) · [`boundaryDiscretizeRegion`](../a-b/boundaryDiscretizeRegion.md) · [`boundaryMesh`](../a-b/boundaryMesh.md) · [`canonicalizePolyhedron`](canonicalizePolyhedron.md) · [`concaveHullMesh`](concaveHullMesh.md)
<!-- END GENERATED -->

Type guard for a convex closed 3-D polyhedron (Mathematica `ConvexPolyhedronQ` parity).

## Details

- Verifies the closed mesh has positive volume and every face's plane keeps all vertices on one side.
- Works on a `PolyhedronRegion` or a plain `{ vertices, faces }`; a non-convex mesh returns `false`.
- The guard is the polyhedron-specific sibling of `convexRegionQ` and handles both region families.

## Examples

### Basic Examples

```ts
convexPolyhedronQ(Icosahedron()); // => true
```

### Scope

```ts
const nc = Polyhedron(
  [
    [0, 0, 0],
    [2, 0, 0],
    [0, 2, 0],
    [0, 0, 2],
    [1, 1, 1],
  ],
  [
    [0, 2, 1],
    [0, 1, 3],
    [0, 3, 2],
    [1, 2, 3],
    [1, 4, 2],
    [2, 4, 3],
    [1, 3, 4],
  ]
);
convexPolyhedronQ(nc); // => false
```

## See Also

[`convexRegionQ`](convexRegionQ.md), [`canonicalizePolyhedron`](canonicalizePolyhedron.md), and [`simplePolyhedronQ`](../s/simplePolyhedronQ.md).
