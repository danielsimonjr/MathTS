# MeshRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
MeshRegion(pointsInput: NativeMatrixInput<number[][]>, cellsInput: NativeMatrixInput<number[][]>): MeshRegionObject
```

**See Also:** [`Ball`](../a-b/Ball.md) · [`Circle`](../c/Circle.md) · [`Disk`](../d-f/Disk.md) · [`HalfLine`](../g-h/HalfLine.md) · [`ImplicitRegion`](../i-l/ImplicitRegion.md) · [`InfiniteLine`](../i-l/InfiniteLine.md) · [`Polygon`](../o-p/Polygon.md) · [`RegularPolygon`](../r-1/RegularPolygon.md)
<!-- END GENERATED -->

Simplicial mesh region (Mathematica `MeshRegion` parity).

## Details

- Supports 2-D triangle meshes, 3-D triangle surface meshes, and 3-D tetrahedral meshes. Cell length decides the dimension: `m x 3` cells are triangles, `m x 4` cells are tetrahedra.
- Measures are computed exactly from the simplices; the boundary measure sums exterior facets.
- `contains` and `signedDistance` locate the query point against the simplices; the signed distance is negative inside, `0` on the boundary, positive outside.
- Sampling is exact measure-weighted and uniform; both `measure()` and `sample` cache-free deterministic.
- Points must share one dimension `d >= 2`; cells must have a uniform vertex count and valid indices.

## Examples

### Basic Examples

```ts
const m = MeshRegion(
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 1, 2],
    [1, 3, 2],
  ]
);
m.measure(); // => 1
m.dimension; // => 2
```

### Scope

```ts
const m = MeshRegion(
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 1, 2],
    [1, 3, 2],
  ]
);
m.contains([0.5, 0.5]); // => true
m.boundaryMeasure(); // => 4
```

### Possible Issues

- Empty point or cell tables throw `TypeError` with `MeshRegion: requires non-empty points and cells arrays`.

## See Also

[`discretizeRegion`](../d-f/discretizeRegion.md), [`meshCells`](meshCells.md), and [`boundaryMesh`](../a-b/boundaryMesh.md).
