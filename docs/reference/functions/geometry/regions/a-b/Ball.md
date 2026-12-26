# Ball

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
Ball(center?: readonly number[], radius?: number): RegionObject
```

**See Also:** [`Circle`](../c/Circle.md) · [`Disk`](../d-f/Disk.md) · [`HalfLine`](../g-h/HalfLine.md) · [`ImplicitRegion`](../i-l/ImplicitRegion.md) · [`InfiniteLine`](../i-l/InfiniteLine.md) · [`MeshRegion`](../m-n/MeshRegion.md) · [`Polygon`](../o-p/Polygon.md) · [`RegularPolygon`](../r-1/RegularPolygon.md)
<!-- END GENERATED -->

Filled `d`-dimensional ball (Mathematica `Ball` parity; defaults to the 3-D unit ball).

## Details

- `measure()` is the exact `d`-ball volume `pi^(d/2) / Gamma(d/2 + 1) * r^d`; `boundaryMeasure()` is `d * measure() / r` (the surface area).
- `signedDistance(p) = ||p - center|| - r`: negative inside, `0` on the boundary, positive outside.
- Center defaults to `[0, 0, 0]` and radius to `1`; both must be finite and the radius positive.
- Implements the full `RegionObject` contract: `contains`, `bounds`, `sample` (uniform by volume).

## Examples

### Basic Examples

```ts
Ball().measure(); // => 4.188790204786391
Ball([0, 0, 0], 2).measure(); // => 33.51032163829113
Ball([0, 0, 0], 2).dimension; // => 3
```

### Scope

```ts
Ball([1, 1, 1], 1).contains([1, 1, 2]); // => true
Ball([1, 1, 1], 1).signedDistance([1, 1, 1]); // => -1
```

### Properties and Relations

```ts
surfaceArea(Ball([0, 0, 0], 1)); // => 12.566370614359174
volume(Ball([0, 0, 0], 1)); // => 4.188790204786391
```

## See Also

[`Disk`](../d-f/Disk.md), [`Circle`](../c/Circle.md), and [`sphere`](../s/sphere.md).
