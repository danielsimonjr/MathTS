# geodesicDilation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/distances-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/distances-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
geodesicDilation(marker: readonly number[] | Float64Array, mask: readonly number[] | Float64Array, opts?: GeodesicMorphologyOptions): number[]
geodesicDilation(marker: readonly (readonly number[])[], mask: readonly (readonly number[])[], opts?: GeodesicMorphologyOptions): number[][]
```

**See Also:** [`binaryDistance`](../a-b/binaryDistance.md) · [`canonicalWarpingDistance`](../c/canonicalWarpingDistance.md) · [`damerauLevenshteinDistance`](../d-f/damerauLevenshteinDistance.md) · [`diceDissimilarity`](../d-f/diceDissimilarity.md) · [`distanceTransform`](../d-f/distanceTransform.md) · [`featureDistance`](../d-f/featureDistance.md) · [`geodesicClosing`](geodesicClosing.md) · [`geodesicErosion`](geodesicErosion.md)
<!-- END GENERATED -->

Morphological reconstruction by dilation (Mathematica `GeodesicDilation` parity).

## Details

- Dilates the marker under the mask: each pass takes `min(mask, dilation(marker))` until the marker stops growing (or `opts.iterations` runs out).
- Neighbourhood is 4-neighbour by default; `opts.cornerNeighbors = true` includes diagonals.
- Marker, mask and result share one shape; mask entries cap the output.

## Examples

### Basic Examples

```ts
geodesicDilation([1, 0], [1, 2]); // => [1, 1]
```

## See Also

[`geodesicErosion`](geodesicErosion.md), [`geodesicOpening`](geodesicOpening.md), and [`distanceTransform`](../d-f/distanceTransform.md).
