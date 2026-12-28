# getExpressionCacheSize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/cell-registry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/cell-registry.ts)

**Surfaces:** package root

**Usage**

```ts
getExpressionCacheSize(): number
```

**See Also:** [`clearExpressionCache`](clearExpressionCache.md) · [`compileExpressionCached`](compileExpressionCached.md) · [`createDefaultCellRegistry`](createDefaultCellRegistry.md)
<!-- END GENERATED -->

Count the expressions currently stored in the shared workbook cache.

## Details

- `getExpressionCacheSize()` returns an integer from 0 to 512. It counts distinct cached source strings, so changing just the input variables leaves the count unchanged.
- A full cache stays at 512 entries as new expressions replace older ones. The count alone cannot distinguish a cache hit from an eviction.

## Examples

### Basic Examples

Look up one source twice and then compile a second expression.

```ts
clearExpressionCache();
compileExpressionCached('x + 1');
compileExpressionCached('x + 1');
getExpressionCacheSize(); // => 1
compileExpressionCached('x + 2');
getExpressionCacheSize(); // => 2
```

### Scope

Compare the size of a private cache with the shared count.

```ts
clearExpressionCache();
const local = new CompiledExpressionCache(2);
local.get('a * b');
local.size; // => 1
getExpressionCacheSize(); // => 0
```

## See Also

[`compileExpressionCached`](compileExpressionCached.md) looks up expressions by source. [`clearExpressionCache`](clearExpressionCache.md) removes all entries from the shared cache.
