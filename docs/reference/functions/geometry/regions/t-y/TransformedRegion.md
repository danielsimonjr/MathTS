# TransformedRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/boolean-regions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/boolean-regions.ts)

**Surfaces:** functions export

**Usage**

```ts
TransformedRegion(regionInput: RegionObject | Polyshape, transform: RegionTransform): RegionObject
```

**See Also:** [`BooleanRegion`](../a-b/BooleanRegion.md) · [`RegionDifference`](../r-1/RegionDifference.md) · [`RegionUnion`](../r-1/RegionUnion.md)
<!-- END GENERATED -->

Image of a region under an invertible geometric transform (Mathematica `TransformedRegion` parity).

## Details

- Supports the geometry transforms: `AffineTransform`, `ScalingTransform`, `TranslationTransform`, `RotationTransform`, and `RigidTransform`.
- The full-dimensional measure scales by `|det A|` (uniform scaling by `scale^dimension`), so measures stay exact.
- `contains` and `signedDistance` forward through the inverse transform to the source region.
- The region or `Polyshape` may be combined with other combinators freely.

## Examples

### Basic Examples

```ts
const t = TransformedRegion(Disk([0, 0], 1), TranslationTransform([1, 2]));
t.contains([1, 2]); // => true
t.measure(); // => 3.141592653589793
```

### Scope

```ts
TransformedRegion(Disk([0, 0], 1), ScalingTransform([2, 2])).measure(); // => 12.566370614359172
```

## See Also

[`geometricTransformation`](../g-h/geometricTransformation.md), [`inverseTransformedRegion`](../i-l/inverseTransformedRegion.md), and `transformedRegion` helpers ([`transformationFunction`](transformationFunction.md)).
