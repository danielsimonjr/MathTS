# RegularPolygon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
RegularPolygon(n: number, radiusOrOptions?: number | RegularPolygonOptions): PolygonRegion
```

**See Also:** [`Ball`](../a-b/Ball.md) · [`Circle`](../c/Circle.md) · [`Disk`](../d-f/Disk.md) · [`HalfLine`](../g-h/HalfLine.md) · [`ImplicitRegion`](../i-l/ImplicitRegion.md) · [`InfiniteLine`](../i-l/InfiniteLine.md) · [`MeshRegion`](../m-n/MeshRegion.md) · [`Polygon`](../o-p/Polygon.md)
<!-- END GENERATED -->

Regular `n`-sided polygon region (Mathematica `RegularPolygon` parity).

## Details

- Defaults to circumradius `1` centered at `[0, 0]`; area is `(n / 2) * r^2 * sin(2 * pi / n)`.
- `n` must be an integer `>= 3`.
- Accepts a circumradius number or an options object `{ radius, center, angle }`; `angle` is the initial vertex angle in radians (default `-pi/2 - pi/n`, which puts one edge flat at the bottom).

## Examples

### Basic Examples

```ts
RegularPolygon(4).measure(); // => 2
RegularPolygon(6).measure(); // => 2.5980762113533156
RegularPolygon(4).dimension; // => 2
```

## See Also

[`Polygon`](../o-p/Polygon.md), [`Triangle`](../t-y/Triangle.md), and [`randomPolygon`](randomPolygon.md).
