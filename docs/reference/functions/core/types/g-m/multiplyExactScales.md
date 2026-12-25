# multiplyExactScales

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
multiplyExactScales(...factors: readonly ExactScale[]): ExactScale
```

**See Also:** [`addExactScales`](../a-f/addExactScales.md) · [`binaryExactScale`](../a-f/binaryExactScale.md) · [`clearExactScaleNumberCache`](../a-f/clearExactScaleNumberCache.md) · [`decimalExactScale`](../a-f/decimalExactScale.md) · [`divideExactScales`](../a-f/divideExactScales.md) · [`exactScaleNumberCacheSize`](../a-f/exactScaleNumberCacheSize.md) · [`exactScaleOf`](../a-f/exactScaleOf.md) · [`exactScaleToNumber`](../a-f/exactScaleToNumber.md)
<!-- END GENERATED -->

Multiply exact scales.

## Details

- `multiplyExactScales(...factors)` multiplies the given scales exactly: the numerators and denominators multiply as integers, and the irrational powers add.
- The fraction is reduced to lowest terms with a positive denominator, so the product of `pi/180` and `180/1` is exactly the scale π again.
- The scale 1 (the empty product) is the identity: a one-argument call returns the argument, and the two-argument fast path returns the other operand when one factor is 1.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(multiplyExactScales(ratioExactScale(22, 7), ratioExactScale(1, 2))); // => '11/7'
```

### Irrational Powers Cancel

```ts
formatExactScale(
  multiplyExactScales(
    divideExactScales(namedIrrationalScale('pi'), ratioExactScale(180)),
    ratioExactScale(180)
  )
); // => '1*pi'
```

## See Also

[`divideExactScales`](../a-f/divideExactScales.md) is the quotient, [`addExactScales`](../a-f/addExactScales.md) the sum, and [`powerExactScale`](../n-r/powerExactScale.md) the integer power.
