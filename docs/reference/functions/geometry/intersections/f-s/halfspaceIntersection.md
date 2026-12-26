# halfspaceIntersection

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/intersections/halfspace-intersection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/intersections/halfspace-intersection.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
halfspaceIntersection(halfspacesInput: NativeMatrixInput<number[][]>, point: ScientificVector): HalfspaceIntersectionResult
```

<!-- END GENERATED -->

Vertices of the bounded polytope defined by halfspaces `A·x + b ≤ 0`.

## Details

- `halfspaceIntersection(halfspaces, interiorPoint)` takes rows `[a₁…a_d, b]` (SciPy's stacked `Ax + b ≤ 0` convention: to feed `a·x ≤ c`, pass row `[a…, −c]`) and a **strictly interior** point `x₀`.
- Returns `{ vertices, incidences }` via the dual-hull route: each dual-hull facet of the transformed points `aᵢ/−(aᵢ·x₀ + bᵢ)` solves one `d × d` linear system per primal vertex.
- `incidences[k]` lists the halfspace indices tight (`a·v + b = 0`) at `vertices[k]`; a true vertex is tight on at least `d` halfspaces.
- Implemented for 2-D and 3-D; other dimensions, non-strictly-interior points, unbounded polytopes, malformed rows and too few halfspaces throw.
- Vertex dedup is relative to the coordinate scale (9 significant digits), and 2-D vertices come out counter-clockwise around their centroid.

## Examples

### Basic Examples

```ts
const r = halfspaceIntersection(
  [
    [-1, 0, 0],
    [1, 0, -1],
    [0, -1, 0],
    [0, 1, -1],
  ],
  [0.5, 0.5]
);
r.vertices; // => [[0, 0], [1, 0], [1, 1], [0, 1]]
```

The four corner vertices of the unit square.

### Scope

```ts
const r = halfspaceIntersection(
  [
    [-1, 0, 0],
    [1, 0, -1],
    [0, -1, 0],
    [0, 1, -1],
  ],
  [0.5, 0.5]
);
r.incidences; // => [[0, 2], [1, 2], [1, 3], [0, 3]]
```

Each corner is tight on exactly the two halfspaces that meet there.

## See Also

[`convhulln`](../../spatial/b-v/convhulln.md) (spatial) runs the same hull machinery on raw points; [`polygonClip`](../../polygons-predicates/a-p/polygonClip.md) (polygons-predicates) clips polygon vertices against one halfplane.
