# Simplex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
Simplex(verticesInput: NativeMatrixInput<number[][]>): SimplexRegion
```

**See Also:** [`Ball`](../a-b/Ball.md) · [`Circle`](../c/Circle.md) · [`Disk`](../d-f/Disk.md) · [`HalfLine`](../g-h/HalfLine.md) · [`ImplicitRegion`](../i-l/ImplicitRegion.md) · [`InfiniteLine`](../i-l/InfiniteLine.md) · [`MeshRegion`](../m-n/MeshRegion.md) · [`Polygon`](../o-p/Polygon.md)
<!-- END GENERATED -->

General `k`-simplex in `R^d` with `k + 1` vertices (Mathematica `Simplex` parity).

## Details

- `measure()` is the exact k-volume via the Gram determinant; `boundaryMeasure()` is the exact sum of facet volumes.
- `contains` uses exact barycentric coordinates; sampling is the exact uniform Dirichlet(1, ..., 1) distribution.
- Requires `0 <= k <= d`.

## Examples

### Basic Examples

```ts
const s = Simplex([
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]);
s.measure(); // => 0.16666666666666666
s.dimension; // => 3
```

### Scope

```ts
Simplex([[0], [3]]).measure(); // => 3
```

## See Also

[`Triangle`](../t-y/Triangle.md) and [`triangulateMesh`](../t-y/triangulateMesh.md).
