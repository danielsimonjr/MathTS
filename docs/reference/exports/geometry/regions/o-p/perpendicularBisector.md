# perpendicularBisector

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/point-constructions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/point-constructions.ts)

**Surfaces:** functions export

**Usage**

```ts
perpendicularBisector(a: readonly number[] | readonly (readonly number[])[] | RegionObject, b?: readonly number[]): RegionObject | GeometricRegionSpec
```

**See Also:** [`midpoint`](../m-n/midpoint.md) · [`nearestFunction`](../m-n/nearestFunction.md) · [`negativelyOrientedPoints`](../m-n/negativelyOrientedPoints.md) · [`positivelyOrientedPoints`](positivelyOrientedPoints.md)
<!-- END GENERATED -->

Set of points equidistant from two points (Mathematica `PerpendicularBisector` parity).

## Details

- In 2-D the result is the perpendicular `InfiniteLine`; in higher dimensions the equidistant hyperplane.
- Accepts the pair `[p1, p2]`, two points, or a segment region.
- The result is a region of the spec family: inspect it through `contains` and `bounds`.

## Examples

### Basic Examples

```ts
const pb = perpendicularBisector([0, 0], [2, 0]);
pb.contains([1, 5]); // => true
```

### Scope

```ts
const pb = perpendicularBisector([0, 0], [2, 0]);
pb.contains([2, 5]); // => false
```

## See Also

[`midpoint`](../m-n/midpoint.md), [`hyperplane`](../g-h/hyperplane.md), and [`nearestFunction`](../m-n/nearestFunction.md).
