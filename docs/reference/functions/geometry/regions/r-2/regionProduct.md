# regionProduct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
regionProduct(...regions: RegionInput[]): GeometricRegionSpec
```

**See Also:** [`octahedron`](../o-p/octahedron.md) · [`parallelepiped`](../o-p/parallelepiped.md) · [`parallelogram`](../o-p/parallelogram.md) · [`parametricRegion`](../o-p/parametricRegion.md) · [`prism`](../o-p/prism.md) · [`pyramid`](../o-p/pyramid.md) · [`rectangle`](../r-1/rectangle.md)
<!-- END GENERATED -->

Cartesian product of regions (Mathematica `RegionProduct` parity).

## Details

- The factors must be region specifications of the spec family; the product stores the factor regions.
- The measure multiplies the factor measures; membership checks every factor.

## Examples

### Basic Examples

```ts
const rp = regionProduct(Disk([0, 0], 1), rectangle([0, 0], [0, 1]));
rp.kind; // => "derived"
rp.measure(); // => 3.1415926535897927
```

## See Also

[`parametricRegion`](../o-p/parametricRegion.md), [`regionConvert`](../r-1/regionConvert.md), and [`parallelepiped`](../o-p/parallelepiped.md).
