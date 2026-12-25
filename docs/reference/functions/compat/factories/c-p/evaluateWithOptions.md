# evaluateWithOptions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/factories/named-instance-exports.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/factories/named-instance-exports.ts)

**Surfaces:** package root

**Usage**

```ts
evaluateWithOptions(expression: string, scope: Record<string, unknown> | Scope, options: CompatEvaluateOptions): unknown
evaluateWithOptions(expression: readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | ...)[])[])[])[]...
evaluateWithOptions(expression: mathFunctions.BridgeMatrix, scope: Record<string, unknown> | Scope, options: CompatEvaluateOptions): mathFunctions.BridgeMatrix
```

**See Also:** [`compile`](compile.md) · [`parserWithOptions`](parserWithOptions.md)
<!-- END GENERATED -->

Evaluate an expression with an explicit `safe` or `unsafe` policy.

## Details

- The first two arguments are those of `evaluate`: an expression string (or a collection of strings) and an optional scope. The third argument carries the policy: `{ safe: true }` or `{ unsafe: true }`.
- The options object must hold `safe` or `unsafe` as an own key; every other third argument raises the mathjs `Too many arguments in function evaluate` error, and the call without the third argument runs the compat default policy (assignment expressions allowed).
- With `{ safe: true }`, an assignment raises `Security: assignment expressions are disabled. Pass \`{ unsafe: true }\` to opt out.`; the guard also applies to property assignment on instances a `safe` evaluation returns.
- A string input returns the value; a collection input returns the collection of the results, in the shape of the input.

## Examples

```ts
const { evaluateWithOptions } = compat;
evaluateWithOptions('2 + 3', {}, { unsafe: true }); // => 5
evaluateWithOptions('x * 2', { x: 4 }, { unsafe: true }); // => 8
evaluateWithOptions('2 + 3'); // => 5
```

```ts
const { evaluateWithOptions } = compat;
evaluateWithOptions(['1 + 1', '2 * 2'], { unsafe: true }); // => [2, 4]
```

## See Also

[`parserWithOptions`](parserWithOptions.md) keeps a policy on a parser with its own scope, and [`compile`](compile.md) compiles once and evaluates many times.
