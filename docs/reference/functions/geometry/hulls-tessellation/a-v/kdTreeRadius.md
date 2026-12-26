# kdTreeRadius

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/hulls-tessellation/point-sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/hulls-tessellation/point-sets.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
kdTreeRadius(points: number[][], query: number[], extent: number): number[]
kdTreeRadius(points: NativeMatrixInput<number[][]>, query: VectorMatrix, extent: number): OutputMatrix
kdTreeRadius(points: VectorMatrix, query: number[], extent: number): OutputMatrix
kdTreeRadius(points: NativeMatrixInput<number[][]>, query: number[] | VectorMatrix, extent: number): number[] | OutputMatrix
```

**See Also:** [`boundingBox`](boundingBox.md) · [`kdTreeKNN`](kdTreeKNN.md) · [`procrustes`](procrustes.md)
<!-- END GENERATED -->

Indices of all points within a Euclidean radius of a query.

## Details

- `kdTreeRadius(points, query, r)` returns input indices in ascending point order (brute-force scan, not a tree walk) for every point with distance `≤ r`.
- Includes boundary hits exactly at the radius.
- The result is empty when no point falls inside.

## Examples

### Basic Examples

```ts
kdTreeRadius(
  [
    [0, 0],
    [1, 0],
    [5, 5],
  ],
  [0, 0],
  1.5
); // => [0, 1]
```

### Scope

Every point on the circle counts. Repeated coordinates retain their distinct input indices, even at radius zero.

```ts
const points = [
  [3, 4],
  [0, 0],
  [6, 0],
  [0, 0],
];
kdTreeRadius(points, [0, 0], 5); // => [0, 1, 3]
kdTreeRadius(points, [0, 0], 0); // => [1, 3]
```

## See Also

[`kdTreeKNN`](kdTreeKNN.md) selects by count; [`nearestNeighbor`](../../shapes/a-n/nearestNeighbor.md) (shapes) is the single-nearest wrapper.
