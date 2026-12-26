# isInterior

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
isInterior(dt: DelaunayTriangulation): boolean[]
isInterior(ps: Polyshape, xOrPoints: readonly number[] | readonly (readonly number[])[], y?: readonly number[]): boolean[]
```

**See Also:** [`addboundary`](addboundary.md) · [`boundary`](boundary.md) · [`boundaryshape`](boundaryshape.md) · [`holes`](holes.md) · [`inpolygon`](inpolygon.md) · [`ishole`](ishole.md) · [`isinterior`](isinterior-2.md) · [`issimplified`](issimplified.md)
<!-- END GENERATED -->

Unified interiority predicate: polyshape point test, or Delaunay interior classification.

## Details

- On a `Polyshape`: `isInterior(ps, queryPoint(s) or xq, yq?)` returns per-point `true` when the point is inside or on the boundary — the MATLAB `isInterior` spelling of `isinterior`.
- On a `DelaunayTriangulation`: `isInterior(dt)` returns a boolean per triangle, classifying which triangles sit inside the constraint (the constrained-Delaunay interior flag).
- The `isinterior` name covers only the polyshape overload; `isInterior` dispatches by the type it receives.
- The two names differ only by case, so [`isinterior`](isinterior-2.md) has its own page, stored as `isinterior-2.md`.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
isInterior(sq, [1, 1]); // => [true]
```

### Scope

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
isInterior(sq, [
  [1, 1],
  [9, 9],
]); // => [true, false]
```

## See Also

[`isinterior`](isinterior-2.md) is the MATLAB lowercase spelling (same result for polyshapes); [`inpolygon`](inpolygon.md) is the raw-vertex form with the separate `on` flag.
