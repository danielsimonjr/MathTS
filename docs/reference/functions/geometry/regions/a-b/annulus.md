# annulus

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
annulus(center?: readonly number[], radii?: number | readonly [number, number], angles?: readonly [number, number]): AnnulusRegion
```

**See Also:** [`affineHalfSpace`](affineHalfSpace.md) · [`affineSpace`](affineSpace.md) · [`boundaryMeshRegionQ`](boundaryMeshRegionQ.md) · [`boundedRegionQ`](boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md) · [`constantRegionQ`](../c/constantRegionQ.md)
<!-- END GENERATED -->

2-D annulus or annular sector (Mathematica `Annulus` parity).

## Details

- Defaults match Wolfram: center `[0, 0]`, radii `[0.5, 1]`, full-angle `[0, 2 * pi]`; area `π (rOuter² − rInner²)` for a full annulus.
- A scalar `radii` value `r` is read as `[r / 2, r]`.
- `angles = [theta1, theta2]` (radians) restricts the wedge; angles are taken modulo `2 * pi`.
- Area-weighted uniform sampling.

## Examples

### Basic Examples

```ts
annulus().measure(); // => 2.356194490192345
annulus([0, 0], [1, 2]).measure(); // => 9.42477796076938
```

### Scope

```ts
annulus([0, 0], 1).measure(); // => 2.356194490192345
```

## See Also

[`Disk`](../d-f/Disk.md), [`Circle`](../c/Circle.md), and [`diskSegment`](../d-f/diskSegment.md).
