# Triangle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
Triangle(verticesInput: NativeMatrixInput<number[][]>): PolygonRegion
```

**See Also:** [`Ball`](../a-b/Ball.md) · [`Circle`](../c/Circle.md) · [`Disk`](../d-f/Disk.md) · [`HalfLine`](../g-h/HalfLine.md) · [`ImplicitRegion`](../i-l/ImplicitRegion.md) · [`InfiniteLine`](../i-l/InfiniteLine.md) · [`MeshRegion`](../m-n/MeshRegion.md) · [`Polygon`](../o-p/Polygon.md)
<!-- END GENERATED -->

2-D or 3-D triangle region with vertices `[a, b, c]` (Mathematica `Triangle` parity).

## Details

- `measure()` is the exact triangle area; `boundaryMeasure()` is the perimeter.
- `contains` uses barycentric coordinates; `signedDistance` is the exact point-to-triangle distance, signed inside the 2-D case.
- Accepts 2-D and 3-D vertices.

## Examples

### Basic Examples

```ts
Triangle([
  [0, 0],
  [1, 0],
  [0, 1],
]).measure(); // => 0.5
```

### Scope

```ts
Triangle([
  [0, 0],
  [1, 0],
  [0, 1],
]).boundaryMeasure(); // => 3.414213562373095
Triangle([
  [0, 0],
  [2, 0],
  [0, 2],
]).contains([0.2, 0.2]); // => true
```

## See Also

[`SASTriangle`](../s/SASTriangle.md), [`sssTriangle`](../s/sssTriangle.md), and [`simplePolygonQ`](../s/simplePolygonQ.md).
