# Polygon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
Polygon(verticesInput: NativeMatrixInput<number[][]>, holesInput?: readonly (readonly (readonly number[])[])[]): PolygonRegion
```

**See Also:** [`Ball`](../a-b/Ball.md) · [`Circle`](../c/Circle.md) · [`Disk`](../d-f/Disk.md) · [`HalfLine`](../g-h/HalfLine.md) · [`ImplicitRegion`](../i-l/ImplicitRegion.md) · [`InfiniteLine`](../i-l/InfiniteLine.md) · [`MeshRegion`](../m-n/MeshRegion.md) · [`RegularPolygon`](../r-1/RegularPolygon.md)
<!-- END GENERATED -->

2-D polygon region with optional holes (Mathematica `Polygon` parity).

## Details

- `verticesInput` is the outer ring (`N x 2`, `N >= 3`); `holesInput` optionally holds additional hole rings.
- `measure()` is the exact area (outer ring minus holes); `boundaryMeasure()` is the total edge length over every ring.
- `contains` uses an exact point-in-rings test; `signedDistance` is the signed distance to the nearest edge (negative strictly inside, positive outside or inside a hole).
- Sampling is exact area-weighted and uniform.

## Examples

### Basic Examples

```ts
Polygon([
  [0, 0],
  [2, 0],
  [2, 1],
  [0, 1],
]).measure(); // => 2
```

### Scope

```ts
Polygon([
  [0, 0],
  [2, 0],
  [2, 1],
  [0, 1],
]).boundaryMeasure(); // => 6
```

## See Also

[`RegularPolygon`](../r-1/RegularPolygon.md), [`Triangle`](../t-y/Triangle.md), and [`simplePolygonQ`](../s/simplePolygonQ.md).
