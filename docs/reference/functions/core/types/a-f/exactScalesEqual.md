# exactScalesEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
exactScalesEqual(a: ExactScale, b: ExactScale): boolean
```

**See Also:** [`addExactScales`](addExactScales.md) · [`binaryExactScale`](binaryExactScale.md) · [`clearExactScaleNumberCache`](clearExactScaleNumberCache.md) · [`decimalExactScale`](decimalExactScale.md) · [`divideExactScales`](divideExactScales.md) · [`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) · [`exactScaleOf`](exactScaleOf.md) · [`exactScaleToNumber`](exactScaleToNumber.md)
<!-- END GENERATED -->

Whether two exact scales are the same number.

## Details

- `exactScalesEqual(a, b)` compares the reduced fractions and the irrational powers, so equality is exact — no double rounding on either side.
- Two rational scales with equal `num` and `den` are equal whatever object holds them; the comparison is by value, not identity.
- A zero `num` compares equal to any other zero scale (the irrational powers of a zero scale do not separate two zeros).

## Options

- None.

## Examples

### Basic Examples

```ts
exactScalesEqual(ratioExactScale(22, 7), ratioExactScale(22, 7)); // => true
exactScalesEqual(ratioExactScale(1, 3), ratioExactScale(2, 6)); // => true
```

### Properties & Relations

```ts
exactScalesEqual(ratioExactScale(1, 3), ratioExactScale(1, 2)); // => false
```

## See Also

[`formatExactScale`](formatExactScale.md) prints a scale for display, and [`exactScaleToNumber`](exactScaleToNumber.md) rounds two scales whose equality this test answers first.
