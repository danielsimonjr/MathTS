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

Divide one exact scale by another, exactly.

## Details

- `divideExactScales(a, b)` computes `a.num*b.den / (a.den*b.num)` and subtracts the irrational powers, in lowest terms with a positive denominator.
- Dividing by a zero denominator throws `RangeError`; dividing by 1 returns `a` unchanged.
- A negative irrational power results (`1/pi` is the empty rational `1/1` times `pi` to the power -1).

## Examples

### Basic Examples

```ts
formatExactScale(divideExactScales(ratioExactScale(3, 4), ratioExactScale(9, 2))); // => "1/6"
formatExactScale(divideExactScales(ratioExactScale(1), namedIrrationalScale('pi'))); // => "1*pi^-1"
```

## See Also

[`multiplyExactScales`](../m-q/multiplyExactScales.md) is the inverse operation., [`powerExactScale`](../m-q/powerExactScale.md) raises a scale to a power., [`namedIrrationalScale`](../m-q/namedIrrationalScale.md) builds a pure irrational scale..
