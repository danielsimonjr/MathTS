# randomPolygon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/random-shapes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/random-shapes.ts)

**Surfaces:** functions export

**Usage**

```ts
randomPolygon(n: number, opts?: RandomPolygonOptions): PlanarPolygonRegionObject
```

**See Also:** [`randomPolyhedron`](randomPolyhedron.md)
<!-- END GENERATED -->

Random convex polygon (Mathematica `RandomPolygon` parity).

## Details

- Generates a random convex `n`-gon from a seeded generator (seed `0` default), uniform over configurations.
- `opts.seed` controls reproducibility; the polygon region specification carries the vertices.

## Examples

### Basic Examples

```ts
randomPolygon(3, { seed: 1 }).vertices.length; // => 3
```

## See Also

[`randomPolyhedron`](randomPolyhedron.md), [`RandomPoint`](RandomPoint.md), and [`Polygon`](../o-p/Polygon.md).
