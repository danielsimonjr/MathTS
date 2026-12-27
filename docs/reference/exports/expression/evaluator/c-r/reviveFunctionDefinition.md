# reviveFunctionDefinition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/evaluator/evaluate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/evaluator/evaluate.ts)

**Surfaces:** package root

**Usage**

```ts
reviveFunctionDefinition(parseFn: (expr: string) => MathNode, mathScope: Record<string, unknown>, source: string, scope: Record<string, unknown> | Scope): unknown
```

**See Also:** [`compileExpressionWithDeps`](compileExpressionWithDeps.md) · [`resolveMode`](resolveMode.md)
<!-- END GENERATED -->

Define one serialized function in a scope: the definition must be one `f(x) = x^2`.

## Details

- `reviveFunctionDefinition(parseFn, mathScope, source, scope)` accepts text that parses to exactly one function definition; anything else throws `Error` before any compile.
- The body of the definition passes the same AST validator as a default expression: no assignment inside the body, no nested definition, no forbidden call, no depth overflow.
- The definition itself is allowed because it only puts a function into the scope; everything the function can compute is what a sandboxed expression can compute. `Parser.fromJSON` uses this to restore the functions of a serialized parser.
- The returned value is the defined function.

## Examples

### Basic Examples

```ts
const fns = {};
reviveFunctionDefinition(parse, defaultMathScope, 'f(x) = x^3', fns);
typeof fns.f; // => 'function'
fns.f(2); // => 8
```

## See Also

[`compileExpressionWithDeps`](compileExpressionWithDeps.md) compiles a plain expression against the same kind of scope, [`resolveMode`](resolveMode.md) resolves the policy flags, and [evaluate](../../../functions/support/c-w/evaluate.md) runs text in one call.
