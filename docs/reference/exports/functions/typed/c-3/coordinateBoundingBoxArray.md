# coordinateBoundingBoxArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/ranges.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/ranges.ts)

**Surfaces:** functions export

**Usage**

```ts
coordinateBoundingBoxArray(box: readonly [readonly number[], readonly number[]], step?: WolframCoordinateStep): NestedValues<number[]>
```

**See Also:** [`coordinateBoundsArray`](coordinateBoundsArray.md) · [`powerRange`](../p-3/powerRange.md) · [`subdivide`](../s-3/subdivide.md) · [`wolframRange`](../w-z/wolframRange.md)
<!-- END GENERATED -->

Coordinate bounding boxes spanning the data grid (Wolfram `CoordinateBoundingBoxArray`).

## Details

- `coords` — Coordinate rows; the boxes cover every grid cell.

## Examples

### Basic Examples

```ts
coordinateBoundingBoxArray([
  [1, 2],
  [3, 4],
]); // => [[[1, 2], [1, 3], [1, 4]], [[2, 2], [2, 3], [2, 4]], [[3, 2], [3, 3], [3, 4]]]
```

## See Also

[`coordinateBoundsArray`](coordinateBoundsArray.md).
