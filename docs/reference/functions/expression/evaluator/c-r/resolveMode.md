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

- The default mode is `'validate'`. Setting `definitions: true` selects `'define'`, which also accepts named definitions. Both modes validate the syntax tree and sanitize the result.
- The compatibility policy and `unsafe: true` select `'skip'`, bypassing both checks. Use this mode only with trusted inputs.
- `safe: true` takes precedence over the compatibility policy and still respects `definitions`. Passing both `safe: true` and `unsafe: true` throws a `TypeError`.

## Examples

### Basic Examples

```ts
resolveMode(); // => 'validate'
resolveMode({ unsafe: true }); // => 'skip'
resolveMode({ definitions: true }); // => 'define'
resolveMode({ policy: 'compat' }); // => 'skip'
resolveMode({ policy: 'compat', safe: true }); // => 'validate'
resolveMode({ safe: true, definitions: true }); // => 'define'
```

## See Also

[`compileExpressionWithDeps`](compileExpressionWithDeps.md) and [`reviveFunctionDefinition`](reviveFunctionDefinition.md) apply the resolved policy, and [evaluate](../../../functions/support/c-w/evaluate.md) is the one-call entry.
