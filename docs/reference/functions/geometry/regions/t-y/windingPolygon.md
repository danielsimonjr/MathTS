# windingPolygon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-shapes-winding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-shapes-winding.ts)

**Surfaces:** functions export

**Usage**

```ts
windingPolygon(poly: readonly (readonly number[])[] | { readonly vertices: readonly (readonly number[])[]; }, rule?: WindingPolygonRule): WindingPolygonRegion
```

**See Also:** [`solidRegionQ`](../s/solidRegionQ.md) · [`spatialObservationRegionQ`](../s/spatialObservationRegionQ.md) · [`sphere`](../s/sphere.md) · [`sphericalShell`](../s/sphericalShell.md) · [`sssTriangle`](../s/sssTriangle.md) · [`tetrahedron`](tetrahedron.md) · [`torus`](torus.md) · [`triangleCenter`](triangleCenter.md)
<!-- END GENERATED -->

Polygon with the non-zero winding fill rule (Mathematica `WindingPolygon` parity).

## Details

- Produces a polygon region whose membership and area use the non-zero winding rule.
- Accepts a vertex ring or polygon region.

## Examples

### Basic Examples

```ts
windingPolygon([
  [0, 0],
  [2, 0],
  [0, 2],
  [2, 2],
]).measure(); // => 2
```

## See Also

[`crossingPolygon`](../c/crossingPolygon.md), [`windingCount`](windingCount.md), and [`Polygon`](../o-p/Polygon.md).
