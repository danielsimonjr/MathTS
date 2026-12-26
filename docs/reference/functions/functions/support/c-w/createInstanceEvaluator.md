# createInstanceEvaluator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/evaluate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/evaluate.ts)

**Surfaces:** functions export

**Usage**

```ts
createInstanceEvaluator(importedExpressionScope: Record<string, unknown>, hiddenNames?: Iterable<string>, matrixLiterals?: boolean, constants?: Readonly<Record<string, () => unknown>>, compatSyntax?: boolean, decimalLiteral?: (value: unknown) => unknown, expressionUnsafeBindings?: Record<string, unknown>): { evaluate: typeof evaluate; compile: typeof compileExpr; parse: typeof parse; }
```

**See Also:** [`compileExpr`](compileExpr.md) · [`evaluate`](evaluate.md) · [`parse`](parse.md) · [`parser`](parser.md) · [`physicsScope`](physicsScope.md) · [`reviver`](reviver.md)
<!-- END GENERATED -->

Build an `evaluate`/`compile`/`parse` triple that closes over per-instance imports.

## Details

- `importedExpressionScope` names the instance's imports; `hiddenNames` removes names of the math scope from resolution.
- Denylisted symbols stay unreachable from safe evaluate even when import tries to override them.

## Examples

### Basic Examples

```ts
createInstanceEvaluator({}).evaluate('2 + 3'); // => 5
```

## See Also

[`evaluate`](evaluate.md), [`compileExpr`](compileExpr.md), and [`parse`](parse.md).
