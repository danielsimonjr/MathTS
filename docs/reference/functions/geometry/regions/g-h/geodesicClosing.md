# geodesicClosing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/distances-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/distances-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
geodesicClosing(data: readonly number[] | Float64Array, radius?: number, opts?: GeodesicMorphologyOptions): number[]
geodesicClosing(data: readonly (readonly number[])[], radius?: number, opts?: GeodesicMorphologyOptions): number[][]
```

**See Also:** [`binaryDistance`](../a-b/binaryDistance.md) · [`canonicalWarpingDistance`](../c/canonicalWarpingDistance.md) · [`damerauLevenshteinDistance`](../d-f/damerauLevenshteinDistance.md) · [`diceDissimilarity`](../d-f/diceDissimilarity.md) · [`distanceTransform`](../d-f/distanceTransform.md) · [`featureDistance`](../d-f/featureDistance.md) · [`geodesicDilation`](geodesicDilation.md) · [`geodesicErosion`](geodesicErosion.md)
<!-- END GENERATED -->

Closing by morphological reconstruction (Mathematica `GeodesicClosing` parity).

## Details

- Dilates the data by a box structuring element of radius `r` (default `1`), then reconstructs by geodesic erosion under the original as ceiling.
- Fills narrow valleys without shifting edges; 2-D input is supported alongside the 1-D core.
- `opts` carries the same `iterations` / `cornerNeighbors` knobs as the reconstruction primitives.

## Examples

### Basic Examples

```ts
geodesicClosing([4, 0, 4], 1); // => [4, 4, 4]
geodesicClosing([4, 0, 4], 0); // => [4, 0, 4]
```

## See Also

[`geodesicOpening`](geodesicOpening.md), [`geodesicDilation`](geodesicDilation.md), and [`geometricMeanFilter`](geometricMeanFilter.md).
