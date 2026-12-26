# triangulation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
triangulation(connectivityList: NativeMatrixInput<number[][]>, points: NativeMatrixInput<number[][]>): Triangulation
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md)
<!-- END GENERATED -->

Builds a MATLAB-parity `triangulation(T, P)` object.

## Details

- `triangulation(connectivityList, points)` represents triangles or tetrahedra over a point matrix; it exposes `connectivityList`, `points`, `dimension` and `simplexDimension` and a `size` getter.
- Validation happens at construction: every simplex must have the same vertex count, every index in range, every coordinate finite and of one common dimension (>= 2); violations throw.
- Edge and k-d-tree caches are built lazily per query, so repeated queries reuse the structure.
- Queries run as free functions (`edges`, `freeBoundary`, …) or as instance methods: `tr.edges()` works the same as `edges(tr)`.

## Examples

### Basic Examples

```ts
const tr = triangulation(
  [
    [0, 1, 2],
    [0, 2, 3],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]
);
tr.size; // => 2
```

### Scope

```ts
const tr = triangulation(
  [
    [0, 1, 2],
    [0, 2, 3],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]
);
edges(tr); // => [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3]]
```

## See Also

[`delaunayn`](../../spatial/b-v/delaunayn.md) (spatial) produces the connectivity this consumes; [`pointLocation`](pointLocation.md) and [`tsearchn`](tsearchn.md) locate points in it.
