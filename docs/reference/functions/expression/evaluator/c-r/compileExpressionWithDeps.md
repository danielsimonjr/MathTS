# compileExpressionWithDeps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/evaluator/evaluate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/evaluator/evaluate.ts)

**Surfaces:** package root

**Usage**

```ts
compileExpressionWithDeps(parseFn: (expr: string) => MathNode, mathScope: Record<string, unknown>, expr: string, options?: EvaluateOptions): CompiledExpression
```

**See Also:** [`resolveMode`](resolveMode.md) · [`reviveFunctionDefinition`](reviveFunctionDefinition.md)
<!-- END GENERATED -->

Compile expression text against an explicit parse function and math scope.

## Details

- `compileExpressionWithDeps(parseFn, mathScope, expr, options?)` is the factory form of [`compileExpression`](compileExpression.md): it never builds a default dependency, so a host with its own namespace controls the whole pipeline.
- The expression resolves its symbols and functions against `mathScope`, whatever built the parse tree; a parse built on a custom scope needs that scope here too.
- The default policy validates the AST pre-compile (`x = 2`, `f(x) = x^2`, calls to expression-building functions and mutating method calls throw) and sanitizes the result. `{ unsafe: true }` or `{ policy: 'compat' }` skips both.
- The returned `CompiledExpression.evaluate(scope?)` takes a plain object or a scope with `has`/`get`/`set`.

## Examples

### Basic Examples

```ts
const mine = { add: (a, b) => a + b, pow: (a, b) => Math.pow(a, b), square: (x) => x * x };
const c = compileExpressionWithDeps(parse, mine, 'square(2 + 3)');
c.evaluate(); // => 25
const withAssign = compileExpressionWithDeps(parse, mine, 'x = 2', { unsafe: true });
withAssign.evaluate({}); // => 2
```

## See Also

[`compileExpression`](compileExpression.md) resolves the default parse and scope for you, [`resolveMode`](resolveMode.md) resolves the policy flags, and [`parse`](../../../functions/support/c-w/parse.md) builds single nodes.
