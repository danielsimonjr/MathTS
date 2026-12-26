# inpolygon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
inpolygon(xq: number | readonly number[], yq: number | readonly number[], xv: readonly number[], yv: readonly number[]): InpolygonResult
inpolygon(queryPoints: readonly number[] | readonly (readonly number[])[], polygonVertices: NativeMatrixInput<number[][]>): InpolygonResult
```

**See Also:** [`addboundary`](addboundary.md) · [`boundary`](boundary.md) · [`boundaryshape`](boundaryshape.md) · [`holes`](holes.md) · [`isInterior`](isInterior.md) · [`ishole`](ishole.md) · [`isinterior`](isinterior-2.md) · [`issimplified`](issimplified.md)
<!-- END GENERATED -->

MATLAB-parity `[in, on]` point-in-polygon test over raw vertices.

## Details

- `inpolygon(xq, yq, xv, yv)` tests coordinate vectors against a polygon given as `xv`/`yv` (with optional `NaN` ring separators); `inpolygon(queryPoints, polygonVertices)` takes an `M x 2` query and `N x 2` polygon array instead.
- Returns `{ in, on }`: `in[i]` is true when the point is inside **or on** the boundary, `on[i]` is true exactly on an edge or vertex.
- Works with holes through the ring collection; point classification is even-odd parity plus an exact boundary distance check.

## Examples

### Basic Examples

```ts
inpolygon([0.5, 3, 9], [0.5, 1, 0], [0, 4, 4, 0], [0, 0, 3, 3]);
// => { in: [true, true, false], on: [false, false, false] }
```

Two points inside the rectangle, one outside.

### Scope

```ts
inpolygon(
  [
    [0.5, 0.5],
    [3, 1],
  ],
  [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ]
);
// => { in: [true, true], on: [false, false] }
```

### Possible Issues

- A point exactly on an edge has both `in` and `on` `true`, because membership includes the boundary.

## See Also

[`isinterior`](isinterior-2.md) is the polyshape-typed form; [`pointInRingsStatus`](../p-t/pointInRingsStatus.md) is the per-ring primitive underneath.
