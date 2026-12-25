# createEvaluate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/evaluator/evaluate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/evaluator/evaluate.ts)

**Surfaces:** package root

**Usage**

```ts
createEvaluate(parseFn?: (expr: string) => MathNode, mathScope?: Record<string, unknown>, cacheKey?: () => string): EvaluateFunction
createEvaluate(parseFn: (expr: string) => MathNode, mathScope: Record<string, unknown>, cacheKey?: () => string): EvaluateFunction
```

**See Also:** [`compileExpressionWithDeps`](compileExpressionWithDeps.md)
<!-- END GENERATED -->

Create an evaluate function bound to a math scope and parse function, with the shared defaults for either one the caller leaves out.

## Details

- `createEvaluate(parseFn?, mathScope?, cacheKey?)` returns an evaluate function. A missing `parseFn` is the default parse, and a missing `mathScope` is the default math scope. The two are independent: the expression resolves its symbols and functions against `mathScope`, whatever built the parse tree.
- The returned function takes one expression string and returns its value, or an array of expression strings and returns an array of values. A per-call `scope` supplies the variable bindings; the scope a definition (`x = 2`) writes into is the one of that call.
- The namespace must carry every name the text needs. A namespace that carries only callbacks takes function calls such as `double(21)`; operator expressions need the operator names, so an easy start is a copy of `defaultMathScope`.
- Compiles are cached per namespace and parse pair, at most 256 entries, keyed by the policy and — when the caller passes `cacheKey` — by its current value. Pass a `cacheKey` when the parse depends on mutable state such as the live `number`/`precision` config, so a parse made under one configuration is never reused under another; omit it when `parseFn` is a pure function of its input.
- `options` is an `EvaluateOptions` record with the same meaning as in [`compileExpression`](compileExpression.md): `unsafe: true` or `policy: 'compat'` runs the mathjs-compatible policy without the validator and the result sanitizer, `definitions: true` allows the definition forms while the validator stays on for the rest, and `safe: true` with `unsafe: true` throws a `TypeError` before any parse.
- Under the default (safe) policy the validator rejects assignments, function definitions, forbidden calls and the array methods that change their receiver, and the result comes back sanitized. A negative real result outside the real domain stays a `Complex`, as in mathjs.

## Examples

### Basic Examples

```ts
const evaluate = createEvaluate();
evaluate('1 + 2'); // => 3
evaluate(['1 + 1', '2 * 3']); // => [2, 6]
```

### Scope

```ts
const evaluate = createEvaluate();
evaluate('x^2', { x: 3 }); // => 9
evaluate('x + 1', { x: 3 }); // => 4
```

### Custom Namespace

```ts
const evaluate = createEvaluate(undefined, { double: (n) => n * 2 });
evaluate('double(21)'); // => 42
```

```ts
const math = { ...defaultMathScope, double: (n) => n * 2 };
const evaluate = createEvaluate(createParse(), math);
evaluate('double(20)'); // => 40
evaluate('add(sin(pi / 2), 1)'); // => 2
```

### Options

```ts
const evaluate = createEvaluate();
evaluate('temp = 5', {}, { policy: 'compat' }); // => 5
```

### Possible Issues

```ts
try {
  createEvaluate()('f(x) = x');
} catch (e) {
  String(e.message).startsWith('Security: function definitions'); // => true
}
```

```ts
try {
  createEvaluate(undefined, {})(['a + b']);
} catch (e) {
  String(e.message).includes('missing in provided namespace'); // => true
}
```

## See Also

[`compileExpression`](compileExpression.md) compiles an expression once with the same default wiring, [`compileExpressionWithDeps`](compileExpressionWithDeps.md) compiles against explicit dependencies, and [`evaluate`](../../../functions/support/c-w/evaluate.md) is the functions-package evaluate against its full scope.
