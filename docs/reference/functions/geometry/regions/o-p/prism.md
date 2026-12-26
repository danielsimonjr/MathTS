# prism

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
prism(points: readonly (readonly number[])[]): SolidPolyhedronRegionObject
```

**See Also:** [`octahedron`](octahedron.md) · [`parallelepiped`](parallelepiped.md) · [`parallelogram`](parallelogram.md) · [`parametricRegion`](parametricRegion.md) · [`pyramid`](pyramid.md) · [`rectangle`](../r-1/rectangle.md) · [`regionProduct`](../r-2/regionProduct.md)
<!-- END GENERATED -->

Filled prism between two polygonal bases (Mathematica `Prism` parity).

## Details

- `prism(points)` takes the first base corners, then the matching corners of the second base; the triangle base `{p1, p2, p3}` form is canonical.
- Bases with more than three corners are accepted.
- A non-planar face throws `RangeError` (`is degenerate`).

## Examples

### Basic Examples

```ts
const pr = prism([
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [0, 1, 1],
]);
pr.measure(); // => 0.5
```

## See Also

[`pyramid`](pyramid.md), [`Polyhedron`](Polyhedron.md), and [`convexPolyhedronQ`](../c/convexPolyhedronQ.md).
