# crossingCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
crossingCount(poly: readonly (readonly number[])[] | PlanarPolygonRegionObject, point: readonly number[], opts?: CrossingCountOptions): number
```

**See Also:** [`aasTriangle`](../a-b/aasTriangle.md) · [`asaTriangle`](../a-b/asaTriangle.md) · [`canonicalizePolygon`](canonicalizePolygon.md) · [`circleThrough`](circleThrough.md) · [`circumscribedBall`](circumscribedBall.md) · [`circumsphere`](circumsphere.md) · [`collinearPoints`](collinearPoints.md) · [`coplanarPoints`](coplanarPoints.md)
<!-- END GENERATED -->

How often a horizontal ray crosses a polygon's edges (Mathematica `CrossingCount` parity).

## Details

- Shoots the horizontal ray from the query point toward `+Infinity` and counts edge crossings: odd means inside under the even-odd rule.
- `opts.mode = 'winding'` returns the signed winding number instead of the unsigned count.
- Accepts a 2-D vertex ring or a polygon region; invalid inputs throw.

## Examples

### Basic Examples

```ts
crossingCount(
  [
    [0, 0],
    [2, 0],
    [1, 2],
  ],
  [1, 1]
); // => 1
crossingCount(
  [
    [0, 0],
    [2, 0],
    [1, 2],
  ],
  [1, 3]
); // => 0
```

### Scope

```ts
crossingCount(
  [
    [0, 0],
    [2, 0],
    [1, 2],
  ],
  [1, 0.5],
  { mode: 'winding' }
); // => 1
```

## See Also

[`crossingPolygon`](crossingPolygon.md), [`windingCount`](../t-y/windingCount.md), and [`pointInPolygon`](../../shapes/p-x/pointInPolygon.md).
