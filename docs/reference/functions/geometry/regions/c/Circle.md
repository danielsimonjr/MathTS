# Circle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
Circle(center?: readonly number[], radius?: number): RegionObject
```

**See Also:** [`Ball`](../a-b/Ball.md) · [`Disk`](../d-f/Disk.md) · [`HalfLine`](../g-h/HalfLine.md) · [`ImplicitRegion`](../i-l/ImplicitRegion.md) · [`InfiniteLine`](../i-l/InfiniteLine.md) · [`MeshRegion`](../m-n/MeshRegion.md) · [`Polygon`](../o-p/Polygon.md) · [`RegularPolygon`](../r-1/RegularPolygon.md)
<!-- END GENERATED -->

1-D circle (circumference) in 2-D space (Mathematica `Circle` parity).

## Details

- `dimension = 1`, `embeddingDimension = 2`, `measure() = 2 * pi * r` (the circumference).
- `contains(p)` tests whether `||p - center||` equals `r` to within `1e-11`.
- `signedDistance(p) = ||p - center|| - r` is non-negative: a `Circle` is a curve, so points strictly inside the disk still sit at a positive distance from the circumference.
- Center defaults to `[0, 0]` and radius to `1`; the radius must be positive.

## Examples

### Basic Examples

```ts
Circle().measure(); // => 6.283185307179586
Circle([0, 0], 2).measure(); // => 12.566370614359172
Circle().dimension; // => 1
```

### Scope

```ts
Circle().contains([1, 0]); // => true
Circle().contains([0, 0]); // => false
Circle([0, 0], 2).signedDistance([1, 1]); // => 0.5857864376269049
```

### Possible Issues

- `Circle` tests the circumference only, not the disk it bounds. Use `Disk` for the filled region.

## See Also

[`Disk`](../d-f/Disk.md), [`Ball`](../a-b/Ball.md), and [`circleThrough`](circleThrough.md).
