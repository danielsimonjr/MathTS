# tsearchn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
tsearchn(points: NativeMatrixInput<number[][]>, simplices: NativeMatrixInput<number[][]>, queryPoints: readonly number[] | readonly (readonly number[])[], tol?: number): TsearchnResult
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md)
<!-- END GENERATED -->

N-dimensional enclosing simplex search (MATLAB `tsearchn` parity).

## Details

- `tsearchn(points, simplices, queryPoints, tol?)` returns `{ indices, barycentric }`: the enclosing simplex index per query or `NaN` for points outside all simplices.
- Internally it builds a `Triangulation` from `points` and `simplices`, so both matrices carry that constructor's validation; the query loop is the shared `pointLocation`.
- Queries accept one point or a batch.

## Examples

### Basic Examples

```ts
const r = tsearchn(
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ],
  [
    [0, 1, 2],
    [0, 2, 3],
  ],
  [[0.5, 0.5]]
);
r.indices; // => [0]
```

## See Also

[`pointLocation`](pointLocation.md) is the object-oriented form; [`nearestvertex`](nearestvertex.md) finds the closest vertex when no enclosing simplex exists.
