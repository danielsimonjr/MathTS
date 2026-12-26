# cone

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
cone(endpoints?: readonly [readonly number[], readonly number[]], radius?: number): ConeRegion
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](canonicalizeRegion.md) · [`conicHullRegion`](conicHullRegion.md) · [`constantRegionQ`](constantRegionQ.md)
<!-- END GENERATED -->

3-D right circular cone (Mathematica `Cone` parity).

## Details

- Defaults match Wolfram: base center `[0, 0, -1]`, apex `[0, 0, 1]`, base radius `1`.
- The measure is the exact cone volume `pi * r^2 * h / 3`.
- The base disk centered at the first endpoint of radius `r`, with the apex at the second endpoint.
- The radius must be non-negative; the apex must differ from the base center.

## Examples

### Basic Examples

```ts
cone(
  [
    [0, 0, -1],
    [0, 0, 1],
  ],
  1
).measure(); // => 2.0943951023931953
```

### Scope

```ts
cone(
  [
    [0, 0, -1],
    [0, 0, 1],
  ],
  1
).contains([0, 0, 1]); // => true
```

## See Also

[`cylinder`](cylinder.md), `Sphere`, and [`tetrahedron`](../t-y/tetrahedron.md).
