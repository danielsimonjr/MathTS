# nearestEdge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/nearest-entities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/nearest-entities.ts)

**Surfaces:** functions export

**Usage**

```ts
nearestEdge(gm: PDEGeometry, points: readonly number[]): number
nearestEdge(gm: PDEGeometry, points: ReadonlyArray<readonly number[]>): number[]
nearestEdge(gm: PDEGeometry, points: readonly number[] | ReadonlyArray<readonly number[]>): number | number[]
```

**See Also:** [`nearestFace`](nearestFace.md)
<!-- END GENERATED -->

Nearest boundary edge (2-D) of a geometry to query points.

## Details

- `nearestEdge(gm, points)` returns the 1-based edge ID closest to each query point — one number for a single point, an array for a list.
- Ties break by edge ID order, and the search is over the boundary edges of the geometry only.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 4], y: [0, 1] });
nearestEdge(g, [0.5, 0.5]); // => 1
```

## See Also

[`nearestFace`](nearestFace.md) and [`findCell`](../e-f/findCell.md).
