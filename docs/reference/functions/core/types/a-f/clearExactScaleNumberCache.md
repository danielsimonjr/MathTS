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

Drop every memoized `exactScaleToNumber` result.

## Details

- `exactScaleToNumber` keeps its results in a string-keyed memo of at most 4,096 entries; the entry used longest ago leaves first. `clearExactScaleNumberCache()` empties that memo.
- The per-object rounding memo of `roundExactScale` is separate and is not cleared.

## Examples

### Basic Examples

```ts
exactScaleToNumber(namedIrrationalScale('pi'));
clearExactScaleNumberCache();
exactScaleNumberCacheSize(); // => 0
```

## See Also

[`exactScaleToNumber`](exactScaleToNumber.md) fills the memo again., [`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) reports the memo size..
