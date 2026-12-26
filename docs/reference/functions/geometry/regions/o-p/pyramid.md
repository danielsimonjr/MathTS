# pyramid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
pyramid(points: readonly (readonly number[])[]): SolidPolyhedronRegionObject
```

**See Also:** [`octahedron`](octahedron.md) · [`parallelepiped`](parallelepiped.md) · [`parallelogram`](parallelogram.md) · [`parametricRegion`](parametricRegion.md) · [`prism`](prism.md) · [`rectangle`](../r-1/rectangle.md) · [`regionProduct`](../r-2/regionProduct.md)
<!-- END GENERATED -->

Filled pyramid over a polygonal base (Mathematica `Pyramid` parity).

## Details

- `pyramid(points)` takes the base corners in ring order, then the apex; the quad base `{p1..p4}` form is canonical.
- The measure is `|base area * height| / 3`.
- A non-planar base throws `RangeError` (`is degenerate`).

## Examples

### Basic Examples

```ts
const py = pyramid([
  [0, 0, 0],
  [2, 0, 0],
  [2, 2, 0],
  [0, 2, 0],
  [1, 1, 2],
]);
py.measure(); // => 2.6666666666666665
```

## See Also

[`prism`](prism.md), [`tetrahedron`](../t-y/tetrahedron.md), and [`convexPolyhedronQ`](../c/convexPolyhedronQ.md).
