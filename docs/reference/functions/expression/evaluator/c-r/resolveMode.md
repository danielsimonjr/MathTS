# resolveMode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/evaluator/evaluate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/evaluator/evaluate.ts)

**Surfaces:** package root

**Usage**

```ts
resolveMode(options?: EvaluateOptions): PolicyMode
```

**See Also:** [`compileExpressionWithDeps`](compileExpressionWithDeps.md) · [`reviveFunctionDefinition`](reviveFunctionDefinition.md)
<!-- END GENERATED -->

Report the policy one evaluate or compile call will run under.

## Details

- Returns `'skip'` under `{ unsafe: true }`, `{ policy: 'compat' }` or both; returns `'validate'` otherwise; and returns `'define'` instead of `'validate'` when `{ definitions: true }` stands and `{ safe: true }` does not force the safe policy.
- `'validate'` and `'define'` validate the AST pre-compile and sanitize the result; under `'define'` the validator also takes named definitions (`x = 2`, `A[1] = 2`, `f(x) = x^2`). `'skip'` runs neither the validator nor the sanitizer.
- `{ safe: true }` forces the safe policy and makes `{ unsafe: true }` in the same options throw a `TypeError` before any parse.
- Hosts that pick a runner call this with the same rule the runner applies.

## Examples

### Basic Examples

```ts
resolveMode(); // => 'validate'
resolveMode({ unsafe: true }); // => 'skip'
resolveMode({ definitions: true }); // => 'define'
resolveMode({ policy: 'compat' }); // => 'skip'
```

## See Also

[`compileExpressionWithDeps`](compileExpressionWithDeps.md) and [`reviveFunctionDefinition`](reviveFunctionDefinition.md) apply the resolved policy, and [evaluate](../../../functions/support/c-w/evaluate.md) is the one-call entry.
