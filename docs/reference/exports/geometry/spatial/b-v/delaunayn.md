# delaunayn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/spatial/delaunay-nd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/spatial/delaunay-nd.ts)

**Surfaces:** functions export

**Usage**

```ts
delaunayn(pointsInput: NativeMatrixInput<number[][]>): number[][]
```

<!-- END GENERATED -->

MATLAB-parity `delaunayn`: N-D Delaunay triangulation as a plain simplex array.

## Details

- Returns a matrix of simplices, each a row of `d + 1` 0-based vertex indices — the MATLAB convention `T = delaunayn(X)`, not a result object.
- Dimension `d >= 2` is supported by parabolic lifting over the N-D quickhull; each simplex is oriented positive (`det([v₀−v_d, …, v_{d−1}−v_d]) > 0`).
- Requires a non-empty point array, dimension at least 2, equal-length finite coordinates, and at least `d + 1` points.
- The structured SciPy-parity class with `neighbors`, `equations`, `find_simplex` and more is `Delaunay` (no page of its own).

## Examples

### Basic Examples

```ts
delaunayn([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
]); // => [[2, 0, 1], [3, 0, 2]]
```

The square triangulates into two positively oriented triangles.

## See Also

[`convhulln`](convhulln.md) and [`voronoin`](voronoin.md) are the other MATLAB-parity wrappers; [`triangulation`](../../triangulation/a-v/triangulation.md) (triangulation category) reads a Delaunay result as a queryable triangulation.
