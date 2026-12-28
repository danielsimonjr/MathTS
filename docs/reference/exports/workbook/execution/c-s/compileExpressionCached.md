# compileExpressionCached

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/cell-registry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/cell-registry.ts)

**Surfaces:** package root

**Usage**

```ts
compileExpressionCached(source: string): CompiledExpression
```

**See Also:** [`clearExpressionCache`](clearExpressionCache.md) · [`createDefaultCellRegistry`](createDefaultCellRegistry.md) · [`getExpressionCacheSize`](getExpressionCacheSize.md)
<!-- END GENERATED -->

Compile a MathTS expression once and evaluate it with different variable values.

## Details

- `compileExpressionCached(source)` returns a handle with an `evaluate(scope)` method. Each call to `evaluate` computes a result from the supplied bindings.
- The shared cache uses the exact source string as its key. Looking up an existing expression refreshes its place in the cache.
- The cache holds up to 512 expressions. Inserting another expression evicts the least recently used entry.

## Examples

### Basic Examples

Evaluate the same polynomial at two points.

```ts
const polynomial = compileExpressionCached('x^2 - 3*x + 2');
polynomial.evaluate({ x: 1 }); // => 0
polynomial.evaluate({ x: 4 }); // => 6
```

### Applications

Calculate a series of invoice totals while varying the tax rate.

```ts
const total = compileExpressionCached('price * (1 + rate)');
[0, 0.05, 0.1].map((rate) => total.evaluate({ price: 80, rate })); // => [80, 84, 88]
```

## See Also

Use [`getExpressionCacheSize`](getExpressionCacheSize.md) to count cached expressions and [`clearExpressionCache`](clearExpressionCache.md) to start a fresh run.
