# CanberraDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/spatial/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/spatial/distances.ts)

**Surfaces:** functions export

**Usage**

```ts
CanberraDistance(u: ScientificVector, v: ScientificVector): number
```

**See Also:** [`BrayCurtisDistance`](BrayCurtisDistance.md) · [`CorrelationDistance`](CorrelationDistance.md) · [`CosineDistance`](CosineDistance.md)
<!-- END GENERATED -->

Canberra distance between two vectors: `Σ |uᵢ − vᵢ| / (|uᵢ| + |vᵢ|)`.

## Details

- Matches `scipy.spatial.distance.canberra` and Mathematica `CanberraDistance`.
- A term with `uᵢ = vᵢ = 0` contributes `0` (its denominator is zero, so it is skipped).
- Vectors must be non-empty and of equal length; a NaN component short-circuits the sum to `NaN`.

## Examples

### Basic Examples

```ts
CanberraDistance([1, 2], [2, 1]); // => 0.6666666666666666
```

### Scope

```ts
CanberraDistance([0, 1], [0, 1]); // => 0
```

## See Also

[`BrayCurtisDistance`](BrayCurtisDistance.md) and [`CorrelationDistance`](CorrelationDistance.md) are the sibling dissimilarities.
