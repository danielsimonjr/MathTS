# powerRange

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/ranges.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/ranges.ts)

**Surfaces:** functions export

**Usage**

```ts
powerRange(a: number, b: number, r = 10): number[]
```

**See Also:** [`coordinateBoundingBoxArray`](../c-3/coordinateBoundingBoxArray.md) · [`coordinateBoundsArray`](../c-3/coordinateBoundsArray.md) · [`subdivide`](../s-3/subdivide.md) · [`wolframRange`](../w-z/wolframRange.md)
<!-- END GENERATED -->

List of powers `r^0 .. r^n` (Wolfram `PowerRange`).

## Details

- [`min`](../../../arithmetic/arith-dispatch/m-s/min.md), [`max`](../../../arithmetic/arith-dispatch/m-s/max.md) — Exponent bounds or base pair.
- `r` — Base.

## Examples

### Basic Examples

```ts
powerRange(1, 2, 3); // => [1]
```

## See Also

[[`subdivide`](../s-3/subdivide.md)](../s-3/subdivide.md) spaces linearly.
