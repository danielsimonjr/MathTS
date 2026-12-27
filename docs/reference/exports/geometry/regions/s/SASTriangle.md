# SASTriangle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
SASTriangle(a: number, gamma: number, b: number): PolygonRegion
```

**See Also:** [`Ball`](../a-b/Ball.md) · [`Circle`](../c/Circle.md) · [`Disk`](../d-f/Disk.md) · [`HalfLine`](../g-h/HalfLine.md) · [`ImplicitRegion`](../i-l/ImplicitRegion.md) · [`InfiniteLine`](../i-l/InfiniteLine.md) · [`MeshRegion`](../m-n/MeshRegion.md) · [`Polygon`](../o-p/Polygon.md)
<!-- END GENERATED -->

Side-Angle-Side triangle (Mathematica `SASTriangle[a, gamma, b]` parity).

## Details

- Vertices are `[0, 0]`, `[b, 0]`, and `[a * cos(gamma), a * sin(gamma)]`; `gamma` is the included angle in radians with `0 < gamma < pi`.
- The area is `0.5 * a * b * sin(gamma)`.
- `a` is the length of the side adjacent to `gamma`, `b` the base side adjacent to `gamma`.

## Examples

### Basic Examples

```ts
SASTriangle(3, Math.PI / 2, 4).measure(); // => 6
SASTriangle(3, Math.PI / 2, 4).contains([1, 1]); // => true
```

## See Also

[`Triangle`](../t-y/Triangle.md), [`sssTriangle`](sssTriangle.md), and [`triangleCenter`](../t-y/triangleCenter.md).
