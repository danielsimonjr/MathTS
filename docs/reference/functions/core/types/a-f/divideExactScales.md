# divideExactScales

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
divideExactScales(a: ExactScale, b: ExactScale): ExactScale
```

**See Also:** [`addExactScales`](addExactScales.md) · [`binaryExactScale`](binaryExactScale.md) · [`clearExactScaleNumberCache`](clearExactScaleNumberCache.md) · [`decimalExactScale`](decimalExactScale.md) · [`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) · [`exactScaleOf`](exactScaleOf.md) · [`exactScaleToNumber`](exactScaleToNumber.md) · [`exactScalesEqual`](exactScalesEqual.md)
<!-- END GENERATED -->

Divide two exact scales.

## Details

- `divideExactScales(a, b)` returns `a / b` exactly, as a reduced fraction with the irrational powers of `b` subtracted.
- A zero denominator throws a `RangeError`; dividing by the scale 1 returns `a` itself.
- The quotient stays reduced to lowest terms with a positive denominator, so `foot / inch` is exactly `12`.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(divideExactScales(namedExactScale('foot'), namedExactScale('inch'))); // => '12'
formatExactScale(divideExactScales(namedIrrationalScale('pi'), ratioExactScale(180))); // => '1/180*pi'
```

## See Also

[`multiplyExactScales`](../m-q/multiplyExactScales.md) is the exact product, [`powerExactScale`](../m-q/powerExactScale.md) raises to an integer power, and [`exactScaleToNumber`](exactScaleToNumber.md) rounds the result to a double.
