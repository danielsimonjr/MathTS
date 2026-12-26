# ImplicitRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
ImplicitRegion(predicate: (point: readonly number[]) => boolean, boundsInput: RegionBounds | readonly (readonly [number, number])[], options?: ImplicitRegionOptions): RegionObject
```

**See Also:** [`Ball`](../a-b/Ball.md) · [`Circle`](../c/Circle.md) · [`Disk`](../d-f/Disk.md) · [`HalfLine`](../g-h/HalfLine.md) · [`InfiniteLine`](InfiniteLine.md) · [`MeshRegion`](../m-n/MeshRegion.md) · [`Polygon`](../o-p/Polygon.md) · [`RegularPolygon`](../r-1/RegularPolygon.md)
<!-- END GENERATED -->

Region defined implicitly by a membership predicate plus a bounding box (Mathematica `ImplicitRegion` parity).

## Details

- `contains(p)` is true for points inside the bounding box (with a `1e-12` tolerance) that satisfy the predicate.
- `measure()` estimates the measure by seeded Monte Carlo over the bounding box: `measureSamples` points (default `20000`), deterministic seed `seed` (default `1655`). The result is cached, so repeated calls return the same estimate.
- `signedDistance` uses the supplied `options.signedDistance` when given; otherwise it returns the distance to the bounding box outside it and `±1` inside according to the predicate.
- `boundaryMeasure()` is `NaN` — an implicit region does not expose a boundary measure.
- `bounds` are exactly the given bounding box.
- Options: `{ signedDistance?, measureSamples?, seed? }`.

## Examples

### Basic Examples

```ts
const unitDisk = ImplicitRegion(
  (p) => p[0] * p[0] + p[1] * p[1] <= 1,
  [
    [-1, 1],
    [-1, 1],
  ]
);
unitDisk.dimension; // => 2
unitDisk.contains([0, 0]); // => true
```

### Scope

```ts
const unitDisk = ImplicitRegion(
  (p) => p[0] * p[0] + p[1] * p[1] <= 1,
  [
    [-1, 1],
    [-1, 1],
  ]
);
unitDisk.contains([2, 0]); // => false
unitDisk.signedDistance([2, 0]); // => 1
```

### Possible Issues

- The Monte Carlo measure is an estimate, not an exact value; pass an exact `signedDistance` or use a mesh for exact measures.

## See Also

[`Disk`](../d-f/Disk.md), [`Ball`](../a-b/Ball.md), and [`regionConvert`](../r-1/regionConvert.md).
