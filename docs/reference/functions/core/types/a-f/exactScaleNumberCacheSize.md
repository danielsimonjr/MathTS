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

How many distinct exact scales have a memoized double.

## Details

- Counts the string-keyed memo of [`exactScaleToNumber`](exactScaleToNumber.md), which holds at most 4,096 entries and evicts the entry used longest ago. A memo hit on a full memo re-inserts its key rather than growing it.
- A reading of 0 after `clearExactScaleNumberCache()` means the memo is empty.

## Examples

### Basic Examples

```ts
exactScaleToNumber(ratioExactScale(1, 7));
exactScaleNumberCacheSize() > 0; // => true
clearExactScaleNumberCache();
exactScaleNumberCacheSize(); // => 0
```

## See Also

[`exactScaleToNumber`](exactScaleToNumber.md) fills the memo., [`clearExactScaleNumberCache`](clearExactScaleNumberCache.md) empties it..
