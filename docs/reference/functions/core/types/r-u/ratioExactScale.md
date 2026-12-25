# ratioExactScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
ratioExactScale(num: number | bigint, den?: number | bigint): ExactScale
```

**See Also:** [`addExactScales`](../a-f/addExactScales.md) · [`binaryExactScale`](../a-f/binaryExactScale.md) · [`clearExactScaleNumberCache`](../a-f/clearExactScaleNumberCache.md) · [`decimalExactScale`](../a-f/decimalExactScale.md) · [`divideExactScales`](../a-f/divideExactScales.md) · [`exactScaleNumberCacheSize`](../a-f/exactScaleNumberCacheSize.md) · [`exactScaleOf`](../a-f/exactScaleOf.md) · [`exactScaleToNumber`](../a-f/exactScaleToNumber.md)
<!-- END GENERATED -->

An exact scale from a ratio of integers.

## Details

- `ratioExactScale(num, den?)` builds the scale `num / den` with `bigint` arithmetic; the second argument defaults to `1`.
- The fraction is reduced to lowest terms with a positive denominator, so two calls spelling the same value give equal scales.
- The ratio carries no irrational factor; combine it with [`namedIrrationalScale`](../m-q/namedIrrationalScale.md) to attach one.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(ratioExactScale(22, 7)); // => '22/7'
formatExactScale(ratioExactScale(5)); // => '5'
```

## See Also

[`decimalExactScale`](../a-f/decimalExactScale.md) reads a decimal literal instead, and [`exactScalesEqual`](../a-f/exactScalesEqual.md) compares the results.
