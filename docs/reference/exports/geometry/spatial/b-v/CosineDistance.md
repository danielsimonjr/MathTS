# CosineDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/spatial/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/spatial/distances.ts)

**Surfaces:** functions export

**Usage**

```ts
CosineDistance(u: ScientificVector, v: ScientificVector): number
```

**See Also:** [`BrayCurtisDistance`](BrayCurtisDistance.md) · [`CanberraDistance`](CanberraDistance.md) · [`CorrelationDistance`](CorrelationDistance.md)
<!-- END GENERATED -->

Compute the cosine distance `1 − (u · v) / (‖u‖ ‖v‖)` between two vectors.

## Details

- Supply two nonempty vectors of equal length. An empty vector or a length mismatch raises a `RangeError`.
- The cosine is clamped to `[-1, 1]` before the `1 −` step; the result lies in `[0, 2]`.
- A zero norm or a `NaN` entry gives `NaN`. For extreme magnitudes, first rescale each vector by a positive factor to keep the squared norms and their product within range.

## Examples

### Basic Examples

```ts
CosineDistance([1, 0], [0, 1]); // => 1
```

Perpendicular vectors have cosine similarity `0` and distance `1`.

### Scope

```ts
CosineDistance([1, 2, 3], [2, 4, 6]); // => 0
```

Positively parallel vectors give distance `0`.

### Possible Issues

- A zero-norm vector returns NaN rather than an error:

```ts
CosineDistance([0, 0], [1, 1]); // => NaN
```

### Properties and Relations

Reversing the direction of one vector gives the largest possible distance, regardless of the difference in lengths.

```ts
CosineDistance([1, 2], [-3, -6]); // => 2
```

## See Also

[`CorrelationDistance`](CorrelationDistance.md) centers the vectors first; [`normalizedSquaredEuclideanDistance`](normalizedSquaredEuclideanDistance.md) is the Mathematica counterpart.
