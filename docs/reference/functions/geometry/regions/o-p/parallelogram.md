# parallelogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
parallelogram(origin?: readonly number[], vectors?: readonly (readonly number[])[]): GeometricRegionSpec
```

**See Also:** [`octahedron`](octahedron.md) · [`parallelepiped`](parallelepiped.md) · [`parametricRegion`](parametricRegion.md) · [`prism`](prism.md) · [`pyramid`](pyramid.md) · [`rectangle`](../r-1/rectangle.md) · [`regionProduct`](../r-2/regionProduct.md)
<!-- END GENERATED -->

Parallelogram spanned from an origin by two edge vectors (Mathematica `Parallelogram` parity).

## Details

- `parallelogram(origin, [v1, v2])` covers `{ origin + s * v1 + t * v2 : 0 <= s, t <= 1 }`; the unit square `[0, 1]^2` is the default.
- The measure is the absolute cross product of the two edge vectors.

## Examples

### Basic Examples

```ts
parallelogram(
  [0, 0],
  [
    [2, 0],
    [0, 1],
  ]
).measure(); // => 2
```

### Scope

```ts
parallelogram().measure(); // => 1
```

## See Also

[`rectangle`](../r-1/rectangle.md), [`parallelepiped`](parallelepiped.md), and [`affineSpace`](../a-b/affineSpace.md).
