# exactScaleNumberCacheSize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
exactScaleNumberCacheSize(): number
```

**See Also:** [`addExactScales`](addExactScales.md) · [`binaryExactScale`](binaryExactScale.md) · [`clearExactScaleNumberCache`](clearExactScaleNumberCache.md) · [`decimalExactScale`](decimalExactScale.md) · [`divideExactScales`](divideExactScales.md) · [`exactScaleOf`](exactScaleOf.md) · [`exactScaleToNumber`](exactScaleToNumber.md) · [`exactScalesEqual`](exactScalesEqual.md)
<!-- END GENERATED -->

How many exact scales have a memoized double.

## Details

- `exactScaleNumberCacheSize()` returns the number of entries `exactScaleToNumber` currently keeps.
- The memo is bounded at 4096 entries; the entry used longest ago leaves first when it fills.
- The count is a test and diagnostic surface: it moves only when `exactScaleToNumber` takes a memo miss.

## Options

- None.

## Examples

### Basic Examples

```ts
clearExactScaleNumberCache();
exactScaleNumberCacheSize(); // => 0
exactScaleToNumber(ratioExactScale(3));
exactScaleNumberCacheSize(); // => 1
```

## See Also

[`clearExactScaleNumberCache`](clearExactScaleNumberCache.md) empties the table, and [`exactScaleToNumber`](exactScaleToNumber.md) fills it.
