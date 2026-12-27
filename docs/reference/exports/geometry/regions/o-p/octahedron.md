# octahedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
octahedron(edgeLength?: number, opts?: OctahedronOptions): SolidPolyhedronRegionObject
```

**See Also:** [`parallelepiped`](parallelepiped.md) · [`parallelogram`](parallelogram.md) · [`parametricRegion`](parametricRegion.md) · [`prism`](prism.md) · [`pyramid`](pyramid.md) · [`rectangle`](../r-1/rectangle.md) · [`regionProduct`](../r-2/regionProduct.md)
<!-- END GENERATED -->

Regular octahedron (Mathematica `Octahedron[l]` parity).

## Details

- Default: unit edge length, centred at the origin, vertices on the coordinate axes; the volume is `sqrt(2) / 3 * l^3`.
- `opts` carries `center` and `angles` (`[theta, phi]`: rotation by `phi` about y, then `theta` about z).

## Examples

### Basic Examples

```ts
octahedron().measure(); // => 0.4714045207910315
octahedron(2).measure(); // => 3.771236166328252
```

## See Also

[`uniformPolyhedron`](../t-y/uniformPolyhedron.md), [`tetrahedron`](../t-y/tetrahedron.md), and [`Icosahedron`](../i-l/Icosahedron.md).
