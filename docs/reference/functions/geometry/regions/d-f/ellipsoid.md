# ellipsoid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
ellipsoid(center: readonly number[], semiAxesOrMatrix: readonly number[] | readonly (readonly number[])[]): EllipsoidRegion
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md)
<!-- END GENERATED -->

`d`-dimensional filled ellipsoid (Mathematica `Ellipsoid` semi-axes or shape-matrix form).

## Details

- `ellipsoid(center, semiAxes)` is axis-aligned with the given semi-axis lengths; `ellipsoid(center, sigma)` with a symmetric positive-definite matrix defines `{ x : (x - center)^T Sigma^-1 (x - center) <= 1 }`.
- The measure is exact: `pi^(d/2) / Gamma(d/2 + 1) * prod(r_i)` for semi-axes, `|Sigma|^0.5` scaled otherwise.
- `contains` evaluates the quadratic form within tolerance; the matrix must be SPD.

## Examples

### Basic Examples

```ts
ellipsoid([0, 0, 0], [1, 1, 1]).measure(); // => 4.1887902047863905
```

### Scope

```ts
ellipsoid([0, 0, 0], [1, 1, 1]).contains([0.9, 0, 0]); // => true
```

## See Also

[`Ball`](../a-b/Ball.md), [`sphere`](../s/sphere.md), and [`ellipsoid`](ellipsoid.md)-based sampling ([`regionFit`](../r-1/regionFit.md)).
