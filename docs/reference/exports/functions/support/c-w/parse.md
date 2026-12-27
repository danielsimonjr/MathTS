# parse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/evaluate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/evaluate.ts)

**Surfaces:** functions export

**Usage**

```ts
parse(expr: string, options?: ParseOptions): activatedFactories.MathNode
parse(expr: string[], options?: ParseOptions): activatedFactories.MathNode[]
parse(expr: string | string[], options?: ParseOptions): activatedFactories.MathNode | activatedFactories.MathNode[]
parse(expr: string): activatedFactories.MathNode
```

**See Also:** [`compileExpr`](compileExpr.md) · [`createInstanceEvaluator`](createInstanceEvaluator.md) · [`evaluate`](evaluate.md) · [`parser`](parser.md) · [`physicsScope`](physicsScope.md) · [`reviver`](reviver.md)
<!-- END GENERATED -->

Parse a math expression string into an AST node.

## Details

- Useful for inspection or pre-compilation; the node's `evaluate(scope?)` runs it.
- A revived node tree compiles against the sandboxed expression namespace.

## Examples

### Basic Examples

```ts
parse('2 + x').type; // => 'OperatorNode'
```

## See Also

[`evaluate`](evaluate.md), [`compileExpr`](compileExpr.md), and [`reviver`](reviver.md).
