# geodesicErosion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/distances-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/distances-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
geodesicErosion(marker: readonly number[] | Float64Array, mask: readonly number[] | Float64Array, opts?: GeodesicMorphologyOptions): number[]
geodesicErosion(marker: readonly (readonly number[])[], mask: readonly (readonly number[])[], opts?: GeodesicMorphologyOptions): number[][]
```

**See Also:** [`binaryDistance`](../a-b/binaryDistance.md) · [`canonicalWarpingDistance`](../c/canonicalWarpingDistance.md) · [`damerauLevenshteinDistance`](../d-f/damerauLevenshteinDistance.md) · [`diceDissimilarity`](../d-f/diceDissimilarity.md) · [`distanceTransform`](../d-f/distanceTransform.md) · [`featureDistance`](../d-f/featureDistance.md) · [`geodesicClosing`](geodesicClosing.md) · [`geodesicDilation`](geodesicDilation.md)
<!-- END GENERATED -->

Morphological reconstruction by erosion (Mathematica `GeodesicErosion` parity).

## Details

- Erodes the marker above the mask: each pass takes `max(mask, erosion(marker))` until the marker stops shrinking.
- Neighbourhood is 4-neighbour by default; `opts.cornerNeighbors = true` includes diagonals.
- Marker, mask and result share one shape; mask entries floor the output.
- Erosion never raises values above the marker: the mask acts as a lower bound and the marker as the ceiling.

## Examples

### Basic Examples

```ts
geodesicErosion([1, 1], [0, 1]); // => [1, 1]
```

## See Also

[`geodesicDilation`](geodesicDilation.md), [`geodesicClosing`](geodesicClosing.md), and [`distanceTransform`](../d-f/distanceTransform.md).
