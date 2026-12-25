# compileExpressionWithDeps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/evaluator/evaluate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/evaluator/evaluate.ts)

**Surfaces:** package root

**Usage**

```ts
compileExpressionWithDeps(parseFn: (expr: string) => MathNode, mathScope: Record<string, unknown>, expr: string, options?: EvaluateOptions): CompiledExpression
```

**See Also:** [`createEvaluate`](createEvaluate.md)
<!-- END GENERATED -->

Compile one expression string against an explicit parse function and math scope.

## Details

- `compileExpressionWithDeps(parseFn, mathScope, expr, options?)` is the factory form of [`compileExpression`](compileExpression.md): the caller supplies the parse function and the namespace, so the compile binds exactly the symbols and operators of `mathScope`.
- The namespace must carry every name the text needs. A symbols-and-callbacks namespace that carries no operators takes function calls such as `square(6)` but no operator expressions; include the arithmetic names (an easy start is a copy of `defaultMathScope`) to compile `n * 2`.
- `options` is an `EvaluateOptions` record with the same meaning as in [`compileExpression`](compileExpression.md): `unsafe: true` or `policy: 'compat'` skips the AST validator and the result sanitizer, `definitions: true` allows the definition forms, and `safe: true` with `unsafe: true` throws before any parse.
- Under the safe policy the result sanitizer wraps the compiled body: the returned `CompiledExpression.evaluate(scope)` sanitizes each result. Under `unsafe: true` the compiled body is returned unwrapped.
- Compile once, evaluate many times: the compiled body takes a fresh scope per call, so one compile serves different bindings.

## Examples

### Basic Examples

```ts
const compiled = compileExpressionWithDeps(createParse(), { square: (n) => n * n }, 'square(6)');
compiled.evaluate({}); // => 36
```

### Reuse Across Scopes

```ts
const twice = compileExpressionWithDeps(createParse(), { ...defaultMathScope }, 'n * 2');
twice.evaluate({ n: 4 }); // => 8
twice.evaluate({ n: 5 }); // => 10
```

### Options

```ts
compileExpressionWithDeps(createParse(), { ...defaultMathScope }, 'y = 9', {
  unsafe: true,
}).evaluate({}); // => 9
```

### Possible Issues

```ts
try {
  compileExpressionWithDeps(createParse(), { ...defaultMathScope }, 'z = 1').evaluate({});
} catch (e) {
  String(e.message).startsWith('Security: assignment'); // => true
}
```

```ts
try {
  compileExpressionWithDeps(createParse(), {}, '1 / 2');
} catch (e) {
  String(e.message).includes('missing in provided namespace'); // => true
}
```

## See Also

[`compileExpression`](compileExpression.md) is the ready-to-call form with the default dependencies, and [`evaluate`](../../../functions/support/c-w/evaluate.md) evaluates an expression without a separate compile step.
