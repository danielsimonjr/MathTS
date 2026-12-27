# windingCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-shapes-winding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-shapes-winding.ts)

**Surfaces:** functions export

**Usage**

```ts
windingCount(poly: readonly (readonly number[])[] | { readonly vertices: readonly (readonly number[])[]; }, point: readonly number[], opts?: WindingCountOptions): number
```

**See Also:** [`solidRegionQ`](../s/solidRegionQ.md) · [`spatialObservationRegionQ`](../s/spatialObservationRegionQ.md) · [`sphere`](../s/sphere.md) · [`sphericalShell`](../s/sphericalShell.md) · [`sssTriangle`](../s/sssTriangle.md) · [`tetrahedron`](tetrahedron.md) · [`torus`](torus.md) · [`triangleCenter`](triangleCenter.md)
<!-- END GENERATED -->

Winding number of a point in a polygon (Mathematica `WindingCount` parity).

## Details

- `windingCount(poly, point)` returns the signed winding number: `1` inside a counter-clockwise ring, `-1` inside a clockwise ring, `0` outside.
- The count accepts a vertex ring or polygon region.

## Examples

### Basic Examples

```ts
windingCount(
  [
    [0, 0],
    [2, 0],
    [1, 2],
  ],
  [1, 0.5]
); // => 1
```

## See Also

[`windingPolygon`](windingPolygon.md), [`crossingCount`](../c/crossingCount.md), and [`crossingPolygon`](../c/crossingPolygon.md).
