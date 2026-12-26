# pointInPolygon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/spatial-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/spatial-queries.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pointInPolygon(pointInput: ScientificVector, polygonInput: NativeMatrixInput<number[][]>): boolean
```

**See Also:** [`convexHull2D`](../a-n/convexHull2D.md)
<!-- END GENERATED -->

Ray-casting point-in-polygon test for one 2-D point.

## Details

- `pointInPolygon(point, polygon)` implements the even-odd ray casting rule and works for convex and concave outlines, open or closed (a repeated final vertex is fine).
- The first argument must be a single `[x, y]` pair; a nested point list throws with a hint that points to `inpolygon` for lists.
- Boundary behavior is not specified by the algorithm: a point exactly on an edge flips parity per edge crossing rule and may read either true or false depending on the crossing count.
- A matrix input passes through `NativeMatrixInput` conversion.

## Examples

### Basic Examples

```ts
const square = [
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
];
pointInPolygon([2, 1], square); // => true
pointInPolygon([5, 1], square); // => false
```

### Properties and Relations

Concave outlines behave like the even-odd rule dictates:

```ts
const notch = [
  [0, 0],
  [4, 0],
  [4, 3],
  [2, 1],
  [0, 3],
];
pointInPolygon([2, 1.5], notch); // => false
pointInPolygon([1, 1.5], notch); // => true
```

## See Also

[`inpolygon`](../../polyshape/a-o/inpolygon.md) (polyshape) is the MATLAB-parity point query with boundary status; [`polygonIsConvex`](../../polygons-predicates/a-p/polygonIsConvex.md) classifies the outline.
