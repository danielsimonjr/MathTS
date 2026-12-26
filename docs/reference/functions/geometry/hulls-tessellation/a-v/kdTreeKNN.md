# kdTreeKNN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/hulls-tessellation/point-sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/hulls-tessellation/point-sets.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
kdTreeKNN(points: number[][], query: number[], extent: number): number[]
kdTreeKNN(points: NativeMatrixInput<number[][]>, query: VectorMatrix, extent: number): OutputMatrix
kdTreeKNN(points: VectorMatrix, query: number[], extent: number): OutputMatrix
kdTreeKNN(points: NativeMatrixInput<number[][]>, query: number[] | VectorMatrix, extent: number): number[] | OutputMatrix
```

**See Also:** [`boundingBox`](boundingBox.md) · [`kdTreeRadius`](kdTreeRadius.md) · [`procrustes`](procrustes.md)
<!-- END GENERATED -->

Indices of the `k` nearest points to a query, in distance order.

## Details

- `kdTreeKNN(points, query, k)` returns up to `k` input indices in ascending distance order (brute-force ranking, not a tree walk).
- `k` is clamped to the point count; `k = 0` gives `[]`; a negative `k` also gives the empty result via `Math.max(0, k)`.
- Ties keep the lower index first.

## Examples

### Basic Examples

```ts
kdTreeKNN(
  [
    [0, 0],
    [1, 0],
    [5, 5],
    [6, 6],
  ],
  [4.5, 4.5],
  2
); // => [2, 3]
```

### Scope

```ts
kdTreeKNN(
  [
    [0, 0],
    [1, 0],
  ],
  [0, 0],
  2
); // => [0, 1]
```

Zero distance sorts first; `k` beyond the point count returns everything.

## See Also

[`nearestNeighbor`](../../shapes/a-n/nearestNeighbor.md) (shapes) wraps the same idea around a k-d tree; [`kdTreeRadius`](kdTreeRadius.md) selects by distance instead of count.
