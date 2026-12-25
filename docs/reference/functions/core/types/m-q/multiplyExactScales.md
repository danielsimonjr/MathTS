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

Multiply exact scales, exactly.

## Details

- `multiplyExactScales(...factors)` multiplies the rationals and adds the irrational powers, in lowest terms with a positive denominator.
- Any factor carrying an irrational contributes that power: `3` times `pi` is the rational `3/1` with `{ pi: 1 }`, still exact.
- With exactly two factors, a factor of 1 returns the other operand unchanged.

## Examples

### Basic Examples

```ts
formatExactScale(multiplyExactScales(ratioExactScale(2), ratioExactScale(3, 5))); // => "6/5"
formatExactScale(multiplyExactScales(ratioExactScale(3), namedIrrationalScale('pi'))); // => "3*pi"
```

## See Also

[`divideExactScales`](../a-f/divideExactScales.md) is the inverse operation., [`powerExactScale`](powerExactScale.md) raises one scale to a power., [`addExactScales`](../a-f/addExactScales.md) adds matching-irrational scales..
