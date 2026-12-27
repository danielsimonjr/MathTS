# halfPlane

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
halfPlane(pOrPair: readonly number[] | readonly [readonly number[], readonly number[]], vOrW: readonly number[], w?: readonly number[]): HalfPlaneRegion
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md)
<!-- END GENERATED -->

Closed half-plane (Mathematica `HalfPlane` parity).

## Details

- Two-arg form: `halfPlane([p1, p2], w)` — the boundary line through `p1`, `p2` extended toward `w`.
- Three-arg form: `halfPlane(p, v, w)` — boundary line `p + t * v` extended toward `w`.
- The boundary line belongs to the region; `contains` is exact on the ray side.
- Unbounded: `measure()` is `Infinity`.

## Examples

### Basic Examples

```ts
const hp = halfPlane(
  [
    [0, 0],
    [1, 0],
  ],
  [0, 1]
);
hp.contains([0, 1]); // => true
hp.contains([0, -1]); // => false
```

### Scope

```ts
const hp = halfPlane(
  [
    [0, 0],
    [1, 0],
  ],
  [0, 1]
);
hp.contains([5, 0]); // => true
hp.contains([5, -1]); // => false
```

## See Also

[`affineHalfSpace`](../a-b/affineHalfSpace.md), [`hyperplane`](hyperplane.md), and [`infinitePlane`](../i-l/infinitePlane.md).
