# subdivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/ranges.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/ranges.ts)

**Surfaces:** functions export

**Usage**

```ts
subdivide(n: number): number[]
subdivide(xmax: number, n: number): number[]
subdivide(xmin: number, xmax: number, n: number): number[]
subdivide(a: number, b?: number, c?: number): number[]
```

**See Also:** [`coordinateBoundingBoxArray`](../c-3/coordinateBoundingBoxArray.md) · [`coordinateBoundsArray`](../c-3/coordinateBoundsArray.md) · [`powerRange`](../p-3/powerRange.md) · [`wolframRange`](../w-z/wolframRange.md)
<!-- END GENERATED -->

Subdivide an interval into equal steps including endpoints (Wolfram `Subdivide`).

## Details

- [`min`](../../../arithmetic/arith-dispatch/m-s/min.md), [`max`](../../../arithmetic/arith-dispatch/m-s/max.md) — Interval endpoints.
- `n` — Step count (default 1).

## Examples

### Basic Examples

```ts
subdivide(1, 2); // => [0, 0.5, 1]
```

## See Also

[[`linspace`](../l-3/linspace.md)](../l-3/linspace.md).
