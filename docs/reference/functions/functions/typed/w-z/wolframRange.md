# wolframRange

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/ranges.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/ranges.ts)

**Surfaces:** functions export

**Usage**

```ts
wolframRange(imax: number): number[]
wolframRange(imin: number, imax: number, step?: number): number[]
wolframRange(a: number, b?: number, step?: number): number[]
```

**See Also:** [`coordinateBoundingBoxArray`](../c-3/coordinateBoundingBoxArray.md) · [`coordinateBoundsArray`](../c-3/coordinateBoundsArray.md) · [`powerRange`](../p-3/powerRange.md) · [`subdivide`](../s-3/subdivide.md)
<!-- END GENERATED -->

Range `{1, 2, ..., n}` (Wolfram `Range`).

## Details

- `n` — Count; a `[min, max]` pair gives the inclusive span.

## Examples

### Basic Examples

```ts
wolframRange(4); // => [1, 2, 3, 4]
```

## See Also

[[`subdivide`](../s-3/subdivide.md)](../s-3/subdivide.md).
