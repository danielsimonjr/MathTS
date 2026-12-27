# distanceND

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/distances.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
distanceND(aInput: ScientificVector, bInput: ScientificVector): f64
```

**See Also:** [`distance2D`](distance2D.md) · [`distance3D`](distance3D.md) · [`distancePointToLine2D`](distancePointToLine2D.md)
<!-- END GENERATED -->

Euclidean distance between two N-dimensional points.

## Details

- Sums squares over `min(a.length, b.length)` dimensions; extra coordinates of the longer vector are ignored.
- The normal range takes the fast `sqrt` path; subnormal sums fall back to `scaledDistance`, which neither loses digits nor overflows (#1259, #1280).
- Coincident points return exactly `0`; a non-array input keeps the `0` of an empty loop — lengths are not validated.

## Examples

### Basic Examples

```ts
distanceND([1, 2, 3, 4], [2, 4, 6, 8]); // => 5.477225575051661
```

### Scope

```ts
distanceND([0, 0, 0], [1, 0, 0, 0]); // => 1
```

The fourth coordinate of the longer vector does not enter the sum.

### Possible Issues

- Mismatched lengths are silently truncated to the shorter one rather than rejected.

## See Also

[`distance2D`](distance2D.md) and [`distance3D`](distance3D.md) are the fixed-dimension fast forms; [`distanceMatrix`](distanceMatrix.md) computes all pairs.
