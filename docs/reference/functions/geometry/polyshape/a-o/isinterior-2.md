# isinterior

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
isinterior(ps: Polyshape, xOrPoints: readonly number[] | readonly (readonly number[])[], y?: readonly number[]): boolean[]
```

**See Also:** [`addboundary`](addboundary.md) · [`boundary`](boundary.md) · [`boundaryshape`](boundaryshape.md) · [`holes`](holes.md) · [`inpolygon`](inpolygon.md) · [`isInterior`](isInterior.md) · [`ishole`](ishole.md) · [`issimplified`](issimplified.md)
<!-- END GENERATED -->

Polyshape interiority predicate: tests query points against a `Polyshape`, counting the boundary as inside.

## Details

- `isinterior(ps, [x, y])`, `isinterior(ps, points)` or `isinterior(ps, x, y)` returns one boolean per query point. A point inside the polyshape or on its boundary is `true`.
- The first argument must be a `Polyshape`; any other value throws a `TypeError`.
- `isInterior` is the camel-case spelling. On a polyshape it returns the same result, and it also accepts a `DelaunayTriangulation`, which `isinterior` does not.
- The two names differ only by case, so this page is stored as `isinterior-2.md` and [`isInterior`](isInterior.md) keeps `isInterior.md`. Both pages exist on Windows and macOS file systems.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
isinterior(sq, [1, 1]); // => [true]
```

### Scope

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
isinterior(sq, [
  [1, 1],
  [9, 9],
]); // => [true, false]
```

## See Also

[`isInterior`](isInterior.md) is the camel-case spelling, which also classifies the triangles of a Delaunay triangulation; [`inpolygon`](inpolygon.md) is the raw-vertex form with the separate `on` flag.
