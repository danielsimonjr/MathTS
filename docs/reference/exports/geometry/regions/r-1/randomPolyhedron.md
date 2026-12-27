# randomPolyhedron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/random-shapes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/random-shapes.ts)

**Surfaces:** functions export

**Usage**

```ts
randomPolyhedron(n: number, opts?: RandomPolyhedronOptions): SolidPolyhedronRegionObject
```

**See Also:** [`randomPolygon`](randomPolygon.md)
<!-- END GENERATED -->

Random convex polyhedron (Mathematica `RandomPolyhedron` parity).

## Details

- Generates a random convex polyhedron (`n`-vertex simplex-like) from a seeded generator (seed `0` default).
- `opts.seed` controls reproducibility.

## Examples

### Basic Examples

```ts
randomPolyhedron(4, { seed: 1 }).vertices.length; // => 4
```

## See Also

[`randomPolygon`](randomPolygon.md), [`RandomPoint`](RandomPoint.md), and [`Polyhedron`](../o-p/Polyhedron.md).
