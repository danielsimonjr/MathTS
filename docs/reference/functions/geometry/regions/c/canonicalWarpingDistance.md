# canonicalWarpingDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/distances-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/distances-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
canonicalWarpingDistance(s1: readonly (number | readonly number[])[] | Float64Array, s2: readonly (number | readonly number[])[] | Float64Array, opts?: CanonicalWarpingOptions): number
```

**See Also:** [`binaryDistance`](../a-b/binaryDistance.md) · [`damerauLevenshteinDistance`](../d-f/damerauLevenshteinDistance.md) · [`diceDissimilarity`](../d-f/diceDissimilarity.md) · [`distanceTransform`](../d-f/distanceTransform.md) · [`featureDistance`](../d-f/featureDistance.md) · [`geodesicClosing`](../g-h/geodesicClosing.md) · [`geodesicDilation`](../g-h/geodesicDilation.md) · [`geodesicErosion`](../g-h/geodesicErosion.md)
<!-- END GENERATED -->

Canonical correlation-analysis distance between two sequences (Mathematica `CanonicalWarpingDistance` parity).

## Details

- Alternates canonical correlation analysis with dynamic time warping until the warp stabilizes (`maxIterations`, default `20`); the distance is measured in the canonical projection space.
- Scalar or vector sequences are accepted (matrix rows are the per-step vectors); a Sakoe–Chiba band `window` restricts the warp path.
- `opts` also carries `dimensionsToKeep` and ridge terms for the CCA system.

## Examples

### Basic Examples

```ts
canonicalWarpingDistance([0, 1, 2, 3], [0, 1, 2, 3]) < 1e-9; // => true
```

## See Also

[`damerauLevenshteinDistance`](../d-f/damerauLevenshteinDistance.md), [`featureDistance`](../d-f/featureDistance.md), and [`distanceTransform`](../d-f/distanceTransform.md).
