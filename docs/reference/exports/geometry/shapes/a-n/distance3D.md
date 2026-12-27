# distance3D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/distances.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
distance3D(aInput: ScientificVector, bInput: ScientificVector): f64
```

**See Also:** [`distance2D`](distance2D.md) · [`distanceND`](distanceND.md) · [`distancePointToLine2D`](distancePointToLine2D.md)
<!-- END GENERATED -->

Euclidean distance between two 3-D points.

## Details

- Returns `sqrt(dx² + dy² + dz²)`.
- Subnormal or overflowing sums of squares fall back to `Math.hypot(#1280)`; the IEEE NaN rule of `hypot` applies (#1259).
- Coincident points return exactly `0`.

## Examples

### Basic Examples

```ts
distance3D([0, 0, 0], [1, 2, 2]); // => 3
```

### Properties and Relations

```ts
const a = [1, 2, 2];
distance3D(a, a); // => 0
```

## See Also

[`distance2D`](distance2D.md) and [`distanceND`](distanceND.md) are the other direct forms; [`dot3D`](dot3D.md), [`cross3D`](cross3D.md) and [`angle3D`](angle3D.md) complete the vector algebra.
