# coordinateBoundsArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/ranges.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/ranges.ts)

**Surfaces:** functions export

**Usage**

```ts
coordinateBoundsArray(bounds: readonly (readonly [number, number])[], step?: WolframCoordinateStep): NestedValues<number[]>
```

**See Also:** [`coordinateBoundingBoxArray`](coordinateBoundingBoxArray.md) · [`powerRange`](../p-3/powerRange.md) · [`subdivide`](../s-3/subdivide.md) · [`wolframRange`](../w-z/wolframRange.md)
<!-- END GENERATED -->

Coordinate bounds of each point in a coordinate tensor (Wolfram `CoordinateBoundsArray`).

## Details

- `coords` — Coordinate rows.

## Examples

### Basic Examples

```ts
coordinateBoundsArray([
  [1, 2],
  [3, 4],
]); // => [[[1, 3], [1, 4]], [[2, 3], [2, 4]]]
```

## See Also

[`coordinateBoundingBoxArray`](coordinateBoundingBoxArray.md).
