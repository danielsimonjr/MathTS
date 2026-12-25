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

Raise an exact scale to an integer power.

## Details

- `powerExactScale(a, n)` computes `a^n` exactly for an integer `n`: the numerator and denominator take the power, and the irrational powers scale by `n`.
- A fractional `n` has no exact form and throws a `RangeError`.
- A negative `n` is the reciprocal (`1/a^|n|`), so `1/16` is an exact scale of `4^-2`.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(powerExactScale(ratioExactScale(2), 3)); // => '8'
formatExactScale(powerExactScale(ratioExactScale(4), -2)); // => '1/16'
```

### Irrational Powers

```ts
formatExactScale(powerExactScale(namedIrrationalScale('pi'), 2)); // => '1*pi^2'
```

## See Also

[`multiplyExactScales`](../g-m/multiplyExactScales.md) is the repeated form, and [`unitPrefixExactScale`](../s-v/unitPrefixExactScale.md) reads its prefix factors through this function.
