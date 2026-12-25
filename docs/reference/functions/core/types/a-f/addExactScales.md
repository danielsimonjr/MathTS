# addExactScales

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
addExactScales(a: ExactScale, b: ExactScale): ExactScale | null
```

**See Also:** [`binaryExactScale`](binaryExactScale.md) · [`clearExactScaleNumberCache`](clearExactScaleNumberCache.md) · [`decimalExactScale`](decimalExactScale.md) · [`divideExactScales`](divideExactScales.md) · [`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) · [`exactScaleOf`](exactScaleOf.md) · [`exactScaleToNumber`](exactScaleToNumber.md) · [`exactScalesEqual`](exactScalesEqual.md)
<!-- END GENERATED -->

Add two exact scales when they carry the same irrational powers.

## Details

- `addExactScales(a, b)` returns `(a + b)` exactly, as a reduced fraction with the shared irrational powers kept.
- An operand that is exactly 0 returns the other operand unchanged.
- When the two scales carry different irrational powers (π and ln 2 count as algebraically independent), the sum has no exact form and the result is `null`.
- The result is reduced to lowest terms with `den > 0`.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(addExactScales(ratioExactScale(1, 2), ratioExactScale(1, 3))); // => '5/6'
```

### Properties & Relations

```ts
addExactScales(namedIrrationalScale('pi'), ratioExactScale(1)) === null; // => true
```

## See Also

[`multiplyExactScales`](../m-q/multiplyExactScales.md) and [`divideExactScales`](divideExactScales.md) are the exact products, and [`exactScalesEqual`](exactScalesEqual.md) compares the results.
