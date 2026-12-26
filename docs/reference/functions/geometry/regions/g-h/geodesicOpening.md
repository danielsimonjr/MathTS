# geodesicOpening

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/distances-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/distances-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
geodesicOpening(data: readonly number[] | Float64Array, radius?: number, opts?: GeodesicMorphologyOptions): number[]
geodesicOpening(data: readonly (readonly number[])[], radius?: number, opts?: GeodesicMorphologyOptions): number[][]
```

**See Also:** [`binaryDistance`](../a-b/binaryDistance.md) · [`canonicalWarpingDistance`](../c/canonicalWarpingDistance.md) · [`damerauLevenshteinDistance`](../d-f/damerauLevenshteinDistance.md) · [`diceDissimilarity`](../d-f/diceDissimilarity.md) · [`distanceTransform`](../d-f/distanceTransform.md) · [`featureDistance`](../d-f/featureDistance.md) · [`geodesicClosing`](geodesicClosing.md) · [`geodesicDilation`](geodesicDilation.md)
<!-- END GENERATED -->

Opening by morphological reconstruction (Mathematica `GeodesicOpening` parity).

## Details

- Erodes the data by a box structuring element of radius `r` (default `1`), then reconstructs under the original by geodesic dilation.
- Removes narrow spikes without shifting edges; 2-D input is supported alongside the 1-D core.
- `opts` carries the same `iterations` / `cornerNeighbors` knobs as the reconstruction primitives.

## Examples

### Basic Examples

```ts
geodesicOpening([0, 4, 0, 0, 4, 0], 1); // => [0, 0, 0, 0, 0, 0]
```

## See Also

[`geodesicClosing`](geodesicClosing.md), [`geodesicErosion`](geodesicErosion.md), and [`geometricMeanFilter`](geometricMeanFilter.md).
