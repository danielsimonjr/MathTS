# circumcircle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/circumcircle.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/circumcircle.ts)

**Surfaces:** functions export

**Usage**

```ts
circumcircle(a: number[], b: number[], c: number[]): { ux: number; uy: number; } | null
```

<!-- END GENERATED -->

Circumcenter of a 2-D triangle `(a, b, c)`.

## Details

- Returns `{ ux, uy }` — the raw circumcenter, not a radius; callers derive the radius as the distance from any vertex to it.
- A degenerate (collinear) triangle with `|d| < 1e-15` returns `null`.
- This is the shared 2-D computation every hull, Delaunay and alpha-shape consumer of the package routes through.

## Examples

### Basic Examples

```ts
circumcircle([0, 0], [2, 0], [0, 2]); // => { ux: 1, uy: 1 }
```

The right triangle's circumcenter sits on the hypotenuse midpoint.

### Possible Issues

- A collinear triple returns `null` rather than an error:

```ts
circumcircle([0, 0], [1, 0], [2, 0]); // => null
```

## See Also

[`circumcenter`](../../triangulation/a-v/circumcenter.md) (triangulation) wraps this into the radius-bearing shape; [`minimumEnclosingCircle`](minimumEnclosingCircle.md) solves the set-level covering problem.
