# clearExpressionCache

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/cell-registry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/cell-registry.ts)

**Surfaces:** package root

**Usage**

```ts
clearExpressionCache(): void
```

**See Also:** [`compileExpressionCached`](compileExpressionCached.md) · [`createDefaultCellRegistry`](createDefaultCellRegistry.md) · [`getExpressionCacheSize`](getExpressionCacheSize.md)
<!-- END GENERATED -->

Remove every compiled expression from the shared workbook cache.

## Details

- `clearExpressionCache()` resets the shared entry count to zero. The next lookup compiles the source again.
- Existing handles can still evaluate their expressions. Clearing the cache leaves workbook cell outputs intact.
- A separate `CompiledExpressionCache` instance manages its own entries. Call its `clear()` method to empty it.

## Examples

### Basic Examples

Start a benchmark with an empty cache.

```ts
compileExpressionCached('2 * x');
clearExpressionCache();
getExpressionCacheSize(); // => 0
```

### Scope

Keep a handle across a reset and evaluate it again.

```ts
const square = compileExpressionCached('x^2');
clearExpressionCache();
square.evaluate({ x: 6 }); // => 36
getExpressionCacheSize(); // => 0
```

## See Also

[`compileExpressionCached`](compileExpressionCached.md) stores and retrieves compiled handles. [`getExpressionCacheSize`](getExpressionCacheSize.md) reports the current entry count.
