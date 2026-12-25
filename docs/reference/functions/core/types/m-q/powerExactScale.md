# powerExactScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
powerExactScale(a: ExactScale, n: number): ExactScale
```

**See Also:** [`addExactScales`](../a-f/addExactScales.md) · [`binaryExactScale`](../a-f/binaryExactScale.md) · [`clearExactScaleNumberCache`](../a-f/clearExactScaleNumberCache.md) · [`decimalExactScale`](../a-f/decimalExactScale.md) · [`divideExactScales`](../a-f/divideExactScales.md) · [`exactScaleNumberCacheSize`](../a-f/exactScaleNumberCacheSize.md) · [`exactScaleOf`](../a-f/exactScaleOf.md) · [`exactScaleToNumber`](../a-f/exactScaleToNumber.md)
<!-- END GENERATED -->

An exact scale raised to an integer power.

## Details

- `powerExactScale(a, n)` raises the rational part to `n` and multiplies each irrational power by `n`; a negative `n` returns the reciprocal.
- A fractional `n` has no exact form in general and throws `RangeError`.

## Examples

### Basic Examples

```ts
formatExactScale(powerExactScale(ratioExactScale(2), 10)); // => "1024"
formatExactScale(powerExactScale(ratioExactScale(2), -2)); // => "1/4"
formatExactScale(powerExactScale(namedIrrationalScale('pi'), 2)); // => "1*pi^2"
```

## See Also

[`multiplyExactScales`](multiplyExactScales.md) repeated multiplication is what large powers compose from., [`divideExactScales`](../a-f/divideExactScales.md) the negative-power reading..
