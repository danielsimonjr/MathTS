# Disk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
Disk(center?: readonly number[], radius?: number): RegionObject
```

**See Also:** [`Ball`](../a-b/Ball.md) · [`Circle`](../c/Circle.md) · [`HalfLine`](../g-h/HalfLine.md) · [`ImplicitRegion`](../i-l/ImplicitRegion.md) · [`InfiniteLine`](../i-l/InfiniteLine.md) · [`MeshRegion`](../m-n/MeshRegion.md) · [`Polygon`](../o-p/Polygon.md) · [`RegularPolygon`](../r-1/RegularPolygon.md)
<!-- END GENERATED -->

Filled 2-D disk (Mathematica `Disk` parity).

## Details

- `measure()` is the area `pi * r^2`; `boundaryMeasure()` is the circumference `2 * pi * r`.
- `signedDistance(p) = ||p - center|| - r`: negative strictly inside, `0` on the boundary, positive outside.
- Center defaults to `[0, 0]` and radius to `1`; the radius must be positive.

## Examples

### Basic Examples

```ts
Disk().measure(); // => 3.141592653589793
Disk().boundaryMeasure(); // => 6.283185307179586
Disk().dimension; // => 2
```

### Scope

```ts
Disk([1, 2], 2).signedDistance([2, 2]); // => -1
```

### Properties and Relations

```ts
surfaceArea(Disk()); // => 3.141592653589793
```

## See Also

[`Circle`](../c/Circle.md), [`Ball`](../a-b/Ball.md), and [`diskSegment`](diskSegment.md).
