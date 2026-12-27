# rectangle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
rectangle(corner?: readonly number[], opposite?: readonly number[]): RectangleRegion
```

**See Also:** [`octahedron`](../o-p/octahedron.md) · [`parallelepiped`](../o-p/parallelepiped.md) · [`parallelogram`](../o-p/parallelogram.md) · [`parametricRegion`](../o-p/parametricRegion.md) · [`prism`](../o-p/prism.md) · [`pyramid`](../o-p/pyramid.md) · [`regionProduct`](../r-2/regionProduct.md)
<!-- END GENERATED -->

Axis-aligned rectangle (Mathematica `Rectangle` parity).

## Details

- `rectangle(corner, opposite)` spans the two corners; `rectangle()` is the unit square `[0, 1]^2`.
- The measure is the product of the side lengths; membership is the closed per-axis interval test.

## Examples

### Basic Examples

```ts
rectangle([0, 0], [1, 2]).measure(); // => 2
```

## See Also

[`parallelogram`](../o-p/parallelogram.md), [`cuboid`](../c/cuboid.md), and [`parallelepiped`](../o-p/parallelepiped.md).
