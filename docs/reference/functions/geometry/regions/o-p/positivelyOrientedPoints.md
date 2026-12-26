# positivelyOrientedPoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/point-constructions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/point-constructions.ts)

**Surfaces:** functions export

**Usage**

```ts
positivelyOrientedPoints(points: readonly (readonly number[])[]): boolean
```

**See Also:** [`midpoint`](../m-n/midpoint.md) · [`nearestFunction`](../m-n/nearestFunction.md) · [`negativelyOrientedPoints`](../m-n/negativelyOrientedPoints.md) · [`perpendicularBisector`](perpendicularBisector.md)
<!-- END GENERATED -->

Whether `d + 1` points are positively oriented (Mathematica `PositivelyOrientedPoints` parity).

## Details

- Returns `true` iff `det[p1 - p0, ..., pd - p0] > 0`; in 2-D this means counter-clockwise order.
- The sign is computed from exact dyadic mantissas, so degenerate (flat) point sets are neither positive nor negative.
- Point count must be `d + 1`.

## Examples

### Basic Examples

```ts
positivelyOrientedPoints([
  [0, 0],
  [2, 0],
  [0, 2],
]); // => true
```

## See Also

[`negativelyOrientedPoints`](../m-n/negativelyOrientedPoints.md), [`windingCount`](../t-y/windingCount.md), and [`crossingCount`](../c/crossingCount.md).
