# compile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/compiler/compile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/compiler/compile.ts)

**Surfaces:** package root

**Usage**

```ts
compile(node: MathNode, mathScope: Record<string, unknown>): CompiledExpression
```

<!-- END GENERATED -->

Compile a parsed expression tree against an explicit math scope.

## Details

- `compile(node, mathScope)` takes a parsed AST node, not text; call [`parse`](../../../functions/support/c-w/parse.md) first to get one.
- The result is `{ evaluate(scope?) }`. A missing scope compiles against an empty one, a scope object is wrapped, and a scope with `has`/`get`/`set` is used as it stands.
- The symbols and functions of the expression resolve against `mathScope` at compile time; operator functions bind at compile time, so a namespace mutated after a compile is not picked up by the compiled body.

## Examples

### Basic Examples

```ts
const node = parse('2 + 3');
const compiled = expr.compile(node, defaultMathScope);
compiled.evaluate(); // => 5
const quad = expr.compile(parse('x^2 + 1'), defaultMathScope);
quad.evaluate({ x: 3 }); // => 10
```

## See Also

[`compileExpression`](../../evaluator/c-r/compileExpression.md) compiles expression text against the default scope without a parsed node, and [`evaluate`](../../../functions/support/c-w/evaluate.md) parses and runs in one call.
