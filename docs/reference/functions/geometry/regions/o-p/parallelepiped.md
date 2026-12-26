# parallelepiped

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
parallelepiped(origin: readonly number[], vectors: readonly (readonly number[])[]): GeometricRegionSpec
```

**See Also:** [`octahedron`](octahedron.md) · [`parallelogram`](parallelogram.md) · [`parametricRegion`](parametricRegion.md) · [`prism`](prism.md) · [`pyramid`](pyramid.md) · [`rectangle`](../r-1/rectangle.md) · [`regionProduct`](../r-2/regionProduct.md)
<!-- END GENERATED -->

Parallelepiped `{ origin + sum t_i v_i : 0 <= t_i <= 1 }` (Mathematica `Parallelepiped` parity).

## Details

- Three edge vectors in 3-D give a polyhedron; two vectors give a polygon; fewer give derived regions.
- The measure is the absolute determinant of the edge matrix.

## Examples

### Basic Examples

```ts
parallelepiped(
  [0, 0, 0],
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 2],
  ]
).measure(); // => 2
```

## See Also

[`parallelogram`](parallelogram.md), [`cuboid`](../c/cuboid.md), and [`convexPolyhedronQ`](../c/convexPolyhedronQ.md).
