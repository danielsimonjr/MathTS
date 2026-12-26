# boundary

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
boundary(ps: Polyshape, id?: number): PolyshapeBoundaryCoords
boundary(points: NativeMatrixInput<number[][]>, shrinkFactor?: number): number[]
```

**See Also:** [`addboundary`](addboundary.md) · [`boundaryshape`](boundaryshape.md) · [`holes`](holes.md) · [`inpolygon`](inpolygon.md) · [`isInterior`](isInterior.md) · [`ishole`](ishole.md) · [`isinterior`](isinterior-2.md) · [`issimplified`](issimplified.md)
<!-- END GENERATED -->

Extracts polyshape boundary coordinates, or the shrink-wrapped boundary of a point cloud.

## Details

- `boundary(ps, id?)` returns `{ x, y, vertices }` for boundary `id` (or the concatenation over every boundary when `id` is omitted).
- `boundary(points, shrinkFactor?)` on a plain 2-D point cloud (at least 3 points) returns the **closed vertex-index loop** around the cloud — MATLAB `boundary(P, s)` parity. `shrinkFactor` in `[0, 1]` (default `0.5`): `0` gives the convex hull loop while `1` tightens to the minimal one-region alpha boundary.
- A non-polyshape first argument routes to the point-cloud form; out-of-range boundary ids throw.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
boundary(sq, 0).x; // => [0, 4, 4, 0]
```

### Scope

```ts
boundary(
  [
    [0, 0],
    [2, 0],
    [4, 0],
    [4, 2],
    [0, 2],
    [2, 1],
  ],
  0.5
); // => [1, 2, 3, 5, 4, 0, 1]
```

The cloud loop closes by repeating the first index at the end.

## See Also

[`boundaryshape`](boundaryshape.md) materializes one boundary as a polyshape; [`alphaShape`](../../hulls-tessellation/a-v/alphaShape.md) (hulls-tessellation) computes the same filtration with measures.
