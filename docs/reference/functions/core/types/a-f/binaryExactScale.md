# binaryExactScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
binaryExactScale(x: number): ExactScale
```

**See Also:** [`addExactScales`](addExactScales.md) · [`clearExactScaleNumberCache`](clearExactScaleNumberCache.md) · [`decimalExactScale`](decimalExactScale.md) · [`divideExactScales`](divideExactScales.md) · [`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) · [`exactScaleOf`](exactScaleOf.md) · [`exactScaleToNumber`](exactScaleToNumber.md) · [`exactScalesEqual`](exactScalesEqual.md)
<!-- END GENERATED -->

The exact value a finite double holds.

## Details

- `binaryExactScale(x)` reads the IEEE 754 bits of `x` and returns the exact rational they spell — `0.1` becomes `3602879701896397 / 36028797018963968`, not the decimal it was written as.
- `exactScaleOf(x)` reads the shortest round-trip decimal of `x` instead, so the two differ for a computed value whose decimal does not round-trip to the same bits.
- Zero returns the scale 0; a non-finite input throws a `RangeError`.
- Subnormals, the integer and fraction bit patterns are all covered: the mantissa is read with the hidden bit and the exponent from the biased field.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(binaryExactScale(0.1)); // => '3602879701896397/36028797018963968'
```

### Properties & Relations

```ts
formatExactScale(binaryExactScale(0)); // => '0'
```

## See Also

[`exactScaleOf`](exactScaleOf.md) reads the decimal a number prints as, and [`exactScaleToNumber`](exactScaleToNumber.md) rounds a scale back to one double.
