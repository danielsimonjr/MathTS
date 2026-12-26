# hyperplane

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
hyperplane(normal: readonly number[], offsetOrPoint?: number | readonly number[]): HyperplaneRegion
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md)
<!-- END GENERATED -->

Hyperplane `{ x : normal · x == c }` (Mathematica `Hyperplane` parity).

## Details

- `hyperplane(normal, c)` puts the plane at offset `c`; `hyperplane(normal, p)` puts it through the point `p`. The offset defaults to `0`.
- `regionDimension` is the ambient dimension minus one; `measure()` is `Infinity` in dimension `>= 2` (a hyperplane has full-dimensional length/area only in 1-D).
- `contains` tests the linear equation within numerical tolerance; the normal must be non-zero.

## Examples

### Basic Examples

```ts
const hp = hyperplane([1, 2, 3], 5);
hp.regionDimension; // => 2
hyperplane([1, 2, 3], 5).contains([0, 1, 1]); // => true
```

### Scope

```ts
hyperplane([1, 0, 0], 5).contains([5, 7, -2]); // => true
```

## See Also

[`infinitePlane`](../i-l/infinitePlane.md), [`affineHalfSpace`](../a-b/affineHalfSpace.md), and [`HalfLine`](HalfLine.md).
