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

Add two exact scales when their irrational factors match.

## Details

- `addExactScales(a, b)` returns the exact sum, reduced to lowest terms with a positive denominator.
- The sum is defined only when `a` and `b` carry the same irrational powers (no irrational factor counts as the matching empty set): the registered irrationals are treated as algebraically independent, so a sum that would mix `pi` with a rational scale has no exact form and the result is `null`.
- A zero operand returns the other scale unchanged.

## Examples

### Basic Examples

```ts
formatExactScale(addExactScales(ratioExactScale(1, 3), ratioExactScale(1, 6))); // => "1/2"
addExactScales(namedIrrationalScale('pi'), ratioExactScale(1, 6)); // => null
```

## See Also

[`multiplyExactScales`](../m-q/multiplyExactScales.md) combines scales multiplicatively., [`exactScalesEqual`](exactScalesEqual.md) compares two scales., [`ratioExactScale`](../r-u/ratioExactScale.md) builds a rational scale., [`formatExactScale`](formatExactScale.md) prints a scale as text..
