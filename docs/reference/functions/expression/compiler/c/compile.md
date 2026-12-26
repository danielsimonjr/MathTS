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
- Supply a math namespace when compiling. The returned object has an `evaluate(scope?)` method. Each evaluation can use different variable bindings. Omitting the evaluation scope gives an empty one.
- Operator implementations bind at compile time. For a named symbol, a binding supplied at evaluation time takes precedence over a value in the math namespace.

## Examples

### Basic Examples

```ts
const node = parse('2 + 3');
const compiled = expr.compile(node, defaultMathScope);
compiled.evaluate(); // => 5
const quad = expr.compile(parse('x^2 + 1'), defaultMathScope);
quad.evaluate({ x: 3 }); // => 10
quad.evaluate({ x: -2 }); // => 5
```

## See Also

[`compileExpression`](../../evaluator/c-r/compileExpression.md) compiles expression text against the default scope without a parsed node, and [`evaluate`](../../../functions/support/c-w/evaluate.md) parses and runs in one call.
