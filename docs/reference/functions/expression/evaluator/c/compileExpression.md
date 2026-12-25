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

Compile an expression string into a reusable compiled form, with the default parse and math scope unless the caller supplies both.

## Details

- `compileExpression(expr, options?)` compiles the text with the default parse function and the default math scope. The result is a `CallableCompiledExpression`: call it with an optional scope, or read it through `.evaluate(scope)`. Both read the same compiled body.
- The four-argument form forwards to `compileExpressionWithDeps`, so a host that owns its own parse function and namespace gets the same compile through this name.
- `options` is an `EvaluateOptions` record: `unsafe: true` or `policy: 'compat'` skips the pre-compile AST validator and the result sanitizer for trusted, hand-authored input; `definitions: true` additionally allows `x = 2`, `A[1] = 2` and `f(x) = x^2` while keeping the validator for everything else; `safe: true` forces the validator on, and `safe: true` together with `unsafe: true` throws a `TypeError` before any parse.
- Under the default (safe) policy the validator rejects assignments, function definitions, calls to the forbidden functions (`import`, `createUnit`, `evaluate`, `parse`, `compile`, `typed`, `simplify`, `derivative`, `help`, `chain`) and the array methods that change their receiver. The walk also enforces the compile depth cap, so a deep left chain throws before `compile` runs.
- The default math scope is the minimal arithmetic namespace: it carries the arithmetic operators, `sin`, `cos`, `sqrt`, `log`, `exp`, `map`, `filter`, `pi`, `e`, `i` and the comparisons, but not the parser names, so a nested expression cannot resolve `parse`, `compile`, `typed` or `simplify`.
- A negative real result outside the real domain stays a `Complex`, as in mathjs: `sqrt(-4)` is `2i`.

## Examples

### Basic Examples

```ts
compileExpression('2 + 3')(); // => 5
compileExpression('x^2 + 1').evaluate({ x: 3 }); // => 10
```

### Call and Evaluate

```ts
const compiled = compileExpression('a * b');
compiled({ a: 3, b: 4 }); // => 12
compiled.evaluate({ a: 5, b: 5 }); // => 25
```

### Options

```ts
compileExpression('x = 2', { definitions: true })(); // => 2
compileExpression('x = 2', { unsafe: true })(); // => 2
```

### Possible Issues

```ts
try {
  compileExpression('x = 2')();
} catch (e) {
  String(e.message).startsWith('Security: assignment'); // => true
}
```

### Complex Results

```ts
compileExpression('sqrt(-4)')().im; // => 2
```

## See Also

[`evaluate`](../../../functions/support/c-w/evaluate.md) evaluates an expression against the full functions scope in one step, and [`parse`](../../../functions/support/c-w/parse.md) gives the node tree that `compile` walks. `defaultMathScope` holds the minimal namespace the one-argument form reads.
