# compile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/factories/named-instance-exports.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/factories/named-instance-exports.ts)

**Surfaces:** compat `create(all)`

**Usage**

```ts
compile(expression: string): CompiledExpressionResult
compile(expression: readonly string[]): CompiledExpressionResult[]
compile(expression: readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | readonly (string | ...)[])[])[])[]...
compile(expression: mathFunctions.BridgeMatrix): mathFunctions.BridgeMatrix
```

**See Also:** [`evaluateWithOptions`](evaluateWithOptions.md) · [`parserWithOptions`](parserWithOptions.md)
<!-- END GENERATED -->

Compile an expression into a function the scope can evaluate many times.

## Details

- The input is an expression string, an array of strings or a Matrix of them; any other first argument raises the mathjs `Unexpected type of argument in function compile` error (expected: string or Array or Matrix or boolean).
- The result holds one `evaluate(scope?)` method per expression; an array input returns an array of results, and a Matrix input returns a Matrix of them.
- The compiled function evaluates against the scope argument of the call, so compiling once and evaluating under many scopes skips the reparse.
- The named export forwards to the default compatibility instance; `create(all).compile` holds the same behavior per instance.

## Examples

```ts
const { compile } = compat;
const f = compile('x^2');
f.evaluate({ x: 3 }); // => 9
```

```ts
const { compile } = compat;
const fs = compile(['1 + 1', '2 * 2']);
fs.map((fn) => fn.evaluate()); // => [2, 4]
```

## See Also

[`evaluateWithOptions`](evaluateWithOptions.md) evaluates once under a policy, and [`parserWithOptions`](parserWithOptions.md) keeps a parser with its own scope.
