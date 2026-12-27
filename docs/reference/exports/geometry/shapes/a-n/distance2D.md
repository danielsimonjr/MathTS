# distance2D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/distances.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
distance2D(aInput: ScientificVector, bInput: ScientificVector): f64
```

**See Also:** [`distance3D`](distance3D.md) · [`distanceND`](distanceND.md) · [`distancePointToLine2D`](distancePointToLine2D.md)
<!-- END GENERATED -->

Euclidean distance between two 2-D points.

## Details

- Returns `sqrt(dx² + dy²)`.
- A sum of squares in `>= SQUARES_SAFE_MIN` and `< Infinity` takes the fast `sqrt` path; subnormal or overflowing sums fall back to `Math.hypot`, which neither overflows nor underflows (#1280) and applies the IEEE NaN rule (#1259).
- Coincident points return exactly `0` without touching `hypot`.

## Examples

### Basic Examples

```ts
distance2D([0, 0], [3, 4]); // => 5
```

### Scope

```ts
distance2D([0, 0], [3e-200, 4e-200]); // => 5e-200
```

A plain `sqrt(x² + y²)` would underflow to `0` here; the `hypot` fallback keeps the exact distance.

## See Also

[`distance3D`](distance3D.md) and [`distanceND`](distanceND.md) extend to higher dimensions; [`distanceMatrix`](distanceMatrix.md) computes all pairs at once.
