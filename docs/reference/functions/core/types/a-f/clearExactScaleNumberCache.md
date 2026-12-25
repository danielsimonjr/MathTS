# clearExactScaleNumberCache

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
clearExactScaleNumberCache(): void
```

**See Also:** [`addExactScales`](addExactScales.md) · [`binaryExactScale`](binaryExactScale.md) · [`decimalExactScale`](decimalExactScale.md) · [`divideExactScales`](divideExactScales.md) · [`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) · [`exactScaleOf`](exactScaleOf.md) · [`exactScaleToNumber`](exactScaleToNumber.md) · [`exactScalesEqual`](exactScalesEqual.md)
<!-- END GENERATED -->

Drop the memo table of rounded exact scales.

## Details

- `clearExactScaleNumberCache()` empties the memo that `exactScaleToNumber` keeps — at most 4096 results, the entry used longest ago leaving first.
- The per-object cache (`roundExactScale`) is untouched: a scale object whose rounded value was already computed keeps it.
- The table is for the repeated unit readings of the unit table; a test calls this to count roundings from a clean state.

## Options

- None.

## Examples

### Basic Examples

```ts
clearExactScaleNumberCache();
exactScaleNumberCacheSize(); // => 0
```

### Properties & Relations

```ts
clearExactScaleNumberCache();
exactScaleToNumber(ratioExactScale(3));
exactScaleNumberCacheSize(); // => 1
```

## See Also

[`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) reports the memo size, and [`exactScaleToNumber`](exactScaleToNumber.md) fills it.
