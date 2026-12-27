# midpoint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/point-constructions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/point-constructions.ts)

**Surfaces:** functions export

**Usage**

```ts
midpoint(a: readonly number[] | readonly (readonly number[])[] | RegionObject, b?: readonly number[]): number[]
```

**See Also:** [`nearestFunction`](nearestFunction.md) · [`negativelyOrientedPoints`](negativelyOrientedPoints.md) · [`perpendicularBisector`](../o-p/perpendicularBisector.md) · [`positivelyOrientedPoints`](../o-p/positivelyOrientedPoints.md)
<!-- END GENERATED -->

Midpoint of two points (Mathematica `Midpoint` parity).

## Details

- `midpoint(a, b)` returns `(a + b) / 2` per coordinate; the paired form `midpoint([a, b])` is accepted, as is a segment region.
- An `InfiniteLine` in gives that line and throws on the missing second point; a region returns its centroid when supported.

## Examples

### Basic Examples

```ts
midpoint([0, 0], [2, 2]); // => [1, 1]
```

## See Also

[`perpendicularBisector`](../o-p/perpendicularBisector.md), [`nearestFunction`](nearestFunction.md), and [`hyperplane`](../g-h/hyperplane.md).
