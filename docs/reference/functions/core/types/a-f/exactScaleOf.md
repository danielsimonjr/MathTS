# exactScaleOf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
exactScaleOf(x: number): ExactScale
```

**See Also:** [`addExactScales`](addExactScales.md) · [`binaryExactScale`](binaryExactScale.md) · [`clearExactScaleNumberCache`](clearExactScaleNumberCache.md) · [`decimalExactScale`](decimalExactScale.md) · [`divideExactScales`](divideExactScales.md) · [`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) · [`exactScaleToNumber`](exactScaleToNumber.md) · [`exactScalesEqual`](exactScalesEqual.md)
<!-- END GENERATED -->

The exact decimal a finite number was meant as.

## Details

- `exactScaleOf(x)` reads `x` through its shortest round-trip decimal (`String(x)`), so `exactScaleOf(0.0254)` is the rational `127/5000` — the value the literal was written as, not the binary double.
- A safe integer returns an exact `n/1`; a non-finite input throws a `RangeError`.
- `binaryExactScale(x)` reads the held bits instead, for a computed value whose decimal does not round-trip to the same bits.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(exactScaleOf(0.0254)); // => '127/5000'
formatExactScale(exactScaleOf(42)); // => '42'
```

## See Also

[`binaryExactScale`](binaryExactScale.md) reads the stored bits, [`decimalExactScale`](decimalExactScale.md) reads a literal string directly, and [`exactScaleToNumber`](exactScaleToNumber.md) rounds a scale back to a double.
