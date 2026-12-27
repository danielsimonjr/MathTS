# polyshape

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
polyshape(xOrVerts?: readonly number[] | readonly (readonly number[])[] | readonly (readonly (readonly number[])[])[], yOrOptions?: readonly number[] | PolyshapeOptions, options?: PolyshapeOptions): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Constructs a MATLAB-parity 2-D `Polyshape` (a polygon with optional holes).

## Details

- Input forms: `polyshape()` (empty), `polyshape(x, y, options?)` with optional `NaN` boundary separators, `polyshape(vertices, options?)` (`N x 2` with optional `[NaN, NaN]` separators), or `polyshape(rings, options?)` (one array of rings per boundary).
- Default `{ simplify: true }` removes self-intersections and normalizes winding: solid outer boundaries become CCW, holes CW. `{ simplify: false }` keeps the raw rings.
- Every coordinate must be finite, except the boundary separators; a ring needs at least three vertices.
- Key members: `area()`, `perimeter()`, `centroid()`, `boundingbox()`, the getters `numRegions`/`numHoles`, and the boolean methods `union`, `intersect`, `subtract`, `xor`.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
sq.area(); // => 12
sq.perimeter(); // => 14
sq.centroid(); // => [2, 1.5]
```

### Scope

```ts
const withHole = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
  [NaN, NaN],
  [1, 1],
  [3, 1],
  [3, 2],
  [1, 2],
]);
withHole.area(); // => 10
```

The `NaN` separator starts a second ring; the inner CW hole subtracts from the area.

## See Also

[`nsidedpoly`](../a-o/nsidedpoly.md) builds regular polygons; [`addboundary`](../a-o/addboundary.md) appends rings; [`inpolygon`](../a-o/inpolygon.md) and [`isinterior`](../a-o/isinterior-2.md) test points against the surface.
