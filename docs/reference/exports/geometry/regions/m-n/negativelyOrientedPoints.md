# negativelyOrientedPoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/point-constructions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/point-constructions.ts)

**Surfaces:** functions export

**Usage**

```ts
negativelyOrientedPoints(points: readonly (readonly number[])[]): boolean
```

**See Also:** [`midpoint`](midpoint.md) · [`nearestFunction`](nearestFunction.md) · [`perpendicularBisector`](../o-p/perpendicularBisector.md) · [`positivelyOrientedPoints`](../o-p/positivelyOrientedPoints.md)
<!-- END GENERATED -->

Whether `d + 1` points are negatively oriented (Mathematica `NegativelyOrientedPoints` parity).

## Details

- Returns `true` iff `det[p1 - p0, ..., pd - p0] < 0`; in 2-D this means clockwise order.
- The sign is computed from exact dyadic mantissas, so degenerate (flat) point sets are neither positive nor negative.
- Point count must be `d + 1`.

## Examples

### Basic Examples

```ts
negativelyOrientedPoints([
  [0, 0],
  [0, 2],
  [2, 0],
]); // => true
```

## See Also

[`positivelyOrientedPoints`](../o-p/positivelyOrientedPoints.md), [`windingCount`](../t-y/windingCount.md), and [`crossingCount`](../c/crossingCount.md).
