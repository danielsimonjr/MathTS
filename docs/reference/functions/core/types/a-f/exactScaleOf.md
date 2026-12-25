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

The exact decimal a finite number prints as, as a rational scale.

## Details

- `exactScaleOf(x)` reads `String(x)`, the shortest decimal that round-trips to `x`, digit for digit: `0.1` is `1/10`, not the binary expansion.
- A safe integer is returned exactly without the string round-trip.
- A non-finite input throws `RangeError`.

## Examples

### Basic Examples

```ts
formatExactScale(exactScaleOf(0.1)); // => "1/10"
formatExactScale(exactScaleOf(0.5)); // => "1/2"
```

## See Also

[`binaryExactScale`](binaryExactScale.md) reads the double itself, not the decimal it was written as., [`decimalExactScale`](decimalExactScale.md) parses an arbitrary decimal literal..
