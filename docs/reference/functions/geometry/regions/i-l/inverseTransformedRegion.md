# inverseTransformedRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
inverseTransformedRegion(reg: GeometricRegionSpec, fn: ((p: readonly number[]) => number[]) | LinearFractionalTransformObject, inputDim?: number): InverseTransformedRegionObject
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md)
<!-- END GENERATED -->

Preimage of a region under a mapping (Mathematica `InverseTransformedRegion` parity).

## Details

- The result is `{ p : f(p) in reg }`; `fn` is a `p => point` function or a `LinearFractionalTransformObject`.
- For an invertible affine mapping the bounds, boundedness, convexity and measure are computed analytically through the inverse matrix and `|det A|`.
- `inputDim` optionally names the domain dimension; it defaults to the target region's embedding dimension.
- Requires a region specification (the region-primitives family); a `RegionObject` throws `TypeError`.
- `contains` evaluates `f(p)` and tests membership in the target, exact for affine `f` with invertible matrix.

## Examples

### Basic Examples

```ts
const pre = inverseTransformedRegion(cuboid([0, 0, 0], [1, 1, 1]), (p) => [p[0] + 1, p[1], p[2]]);
pre.contains([0, 0, 0]); // => true
pre.contains([-1, 0, 0]); // => true
```

### Scope

```ts
const pre = inverseTransformedRegion(ellipsoid([0, 0, 0], [1, 1, 1]), (p) => [
  2 * p[0],
  2 * p[1],
  2 * p[2],
]);
pre.contains([0.4, 0, 0]); // => true
```

## See Also

[`TransformedRegion`](../t-y/TransformedRegion.md), [`linearFractionalTransform`](linearFractionalTransform.md), and [`inverseTransformedRegion`](inverseTransformedRegion.md) helpers ([`inverseFunction`](inverseFunction.md)).
