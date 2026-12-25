# compileExpression

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/evaluator/default-instance.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/evaluator/default-instance.ts)

**Surfaces:** package root

**Usage**

```ts
compileExpression(expr: string, options?: EvaluateOptions): CallableCompiledExpression
compileExpression(parseFn: (expr: string) => MathNode, mathScopeIn: Record<string, unknown>, expr: string, options?: EvaluateOptions): CompiledExpression
```

<!-- END GENERATED -->

Compile expression text once and run it many times against the default scope.

## Details

- `compileExpression(expr, options?)` takes text: it parses with the default parse and compiles against the default math scope. The result is callable and also carries `.evaluate(scope?)`; both read the same compiled body.
- The factory form `compileExpression(parseFn, mathScope, expr, options?)` compiles against a caller-provided parse and namespace; see [`compileExpressionWithDeps`](compileExpressionWithDeps.md).
- The default policy validates the AST pre-compile and sanitizes the result. `{ unsafe: true }` or `{ policy: 'compat' }` skips both; `{ safe: true }` forces the validation and rejects `{ unsafe: true }` in the same options.
- Compiled expressions are cached (256 per namespace and parser pair), so repeated compiles of the same text are cheap.

## Examples

### Basic Examples

```ts
const h = compileExpression('sqrt(3^2 + 4^2)^2');
h(); // => 25
const lin = compileExpression('a * b + 1');
lin.evaluate({ a: 4, b: 6 }); // => 25
```

## See Also

[`compileExpressionWithDeps`](compileExpressionWithDeps.md) binds an explicit parse and scope, [evaluate](../../../functions/support/c-w/evaluate.md) evaluates text in one call, and `defaultMathScope` holds the namespace the one-argument form uses.
