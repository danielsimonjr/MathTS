# minkowskiSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/polygon-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/polygon-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
minkowskiSum(a: readonly Pt[], b: readonly Pt[]): Pt[]
```

**See Also:** [`earClipping`](earClipping.md) · [`polygonClip`](polygonClip.md)
<!-- END GENERATED -->

Minkowski sum of two convex polygons.

## Details

- `minkowskiSum(a, b)` sums every pair of vertices and returns the counter-clockwise convex hull of the sums, via `convexHull2D`.
- The input polygons must be convex for the result to be the true Minkowski sum (the pairwise-sum construction is only exact on convex inputs).
- The result's vertices are coordinate pairs, not indices into the inputs.

## Examples

### Basic Examples

```ts
minkowskiSum(
  [
    [0, 0],
    [2, 0],
    [0, 2],
  ],
  [
    [1, 0],
    [0, 1],
  ]
); // => [[0, 1], [1, 0], [3, 0], [0, 3]]
```

Summing a triangle with the unit segment pair dilates it to the triangle plus a hull of the offsets.

## See Also

[`convexHull2D`](../../shapes/a-n/convexHull2D.md) supplies the final hull; [`polybuffer`](../../polyshape/p-t/polybuffer.md) (polyshape) offsets a polygon by a distance instead of a polytope.
