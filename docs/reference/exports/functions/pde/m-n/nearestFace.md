# nearestFace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/nearest-entities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/nearest-entities.ts)

**Surfaces:** functions export

**Usage**

```ts
nearestFace(gm: PDEGeometry, points: readonly number[]): number
nearestFace(gm: PDEGeometry, points: ReadonlyArray<readonly number[]>): number[]
nearestFace(gm: PDEGeometry, points: readonly number[] | ReadonlyArray<readonly number[]>): number | number[]
```

**See Also:** [`nearestEdge`](nearestEdge.md)
<!-- END GENERATED -->

Nearest cell face (3-D) or face (2-D) of a geometry to query points.

## Details

- `nearestFace(gm, points)` returns the 1-based face ID closest to each query point — one number for a single point, an array for a list.
- Points that lie inside a 2-D face measure to that face's boundary; ties break by edge ID order.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 4], y: [0, 1] });
nearestFace(g, [0.5, 0.5]); // => 1
nearestFace(g, [
  [0.5, 0.5],
  [3.5, 0.5],
]); // => [1, 1]
```

## See Also

[`nearestEdge`](nearestEdge.md) and [`findCell`](../e-f/findCell.md).
