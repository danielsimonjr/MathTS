# diskSegment

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
diskSegment(center?: readonly number[], radii?: number | readonly [number, number], angles?: readonly [number, number]): DiskSegmentRegion
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md)
<!-- END GENERATED -->

Chord-bounded circular or elliptical segment (Mathematica `DiskSegment` parity).

## Details

- The region is bounded by the arc from `theta1` to `theta2` and the straight chord between the arc endpoints.
- Area `0.5 * rx * ry * (delta - sin(delta))` with `delta = theta2 - theta1`; default angles `[0, pi / 2]`.
- Defaults match Wolfram: center `[0, 0]`, unit radii.
- `radii` `[rx, ry]` gives an elliptical segment; a scalar radius describes a circle.

## Examples

### Basic Examples

```ts
diskSegment().measure(); // => 0.2853981633974483
```

### Scope

```ts
const q = diskSegment([0, 0], [2, 1], [0, Math.PI]);
q.contains([3, 0]); // => false
```

## See Also

[`Disk`](Disk.md), [`annulus`](../a-b/annulus.md), and [`Circle`](../c/Circle.md).
