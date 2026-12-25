# exactScaleToNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
exactScaleToNumber(s: ExactScale): number
```

**See Also:** [`addExactScales`](addExactScales.md) · [`binaryExactScale`](binaryExactScale.md) · [`clearExactScaleNumberCache`](clearExactScaleNumberCache.md) · [`decimalExactScale`](decimalExactScale.md) · [`divideExactScales`](divideExactScales.md) · [`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) · [`exactScaleOf`](exactScaleOf.md) · [`exactScalesEqual`](exactScalesEqual.md)
<!-- END GENERATED -->

The scale as a double, rounded once.

## Details

- `exactScaleToNumber(s)` folds each irrational power through its registry digits (each registered irrational is a decimal truncated to 120 places) and rounds the single resulting ratio `num/den` to the nearest double, halfway cases to even.
- The result is the double nearest the true value unless that value lies within about `1e-118` (relative) of a midpoint between two doubles.
- The result is memoized: repeated calls with an equal scale reuse it, and a memo of 4,096 entries evicts the one used longest ago.

## Examples

### Basic Examples

```ts
exactScaleToNumber(namedIrrationalScale('pi')); // => 3.141592653589793
exactScaleToNumber(ratioExactScale(1, 3)); // => 0.3333333333333333
```

## See Also

[`binaryExactScale`](binaryExactScale.md) builds the exact scale of a computed double., [`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) reports the memo size., [`formatExactScale`](formatExactScale.md) prints the scale instead of rounding it..
