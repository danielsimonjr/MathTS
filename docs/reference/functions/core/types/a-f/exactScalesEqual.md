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

- `exactScalesEqual(a, b)` is true when `a` and `b` hold the same reduced fraction and the same nonzero irrational powers. Two zero scales compare equal whatever irrational powers they name, because zero times any irrational is still zero.
- Powers compare by registry name and integer value, so `{ pi: 1 }` and `{ pi: 2 }` are different numbers.

## Examples

### Basic Examples

```ts
exactScalesEqual(binaryExactScale(0.5), ratioExactScale(1, 2)); // => true
exactScalesEqual(namedIrrationalScale('pi'), ratioExactScale(355, 113)); // => false
```

## See Also

[`irrationalPower`](../g-l/irrationalPower.md) reads one irrational power of a scale., [`formatExactScale`](formatExactScale.md) prints the two forms for a human check..
