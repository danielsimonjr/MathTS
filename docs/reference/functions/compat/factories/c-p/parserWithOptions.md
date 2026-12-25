# parserWithOptions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/factories/named-instance-exports.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/factories/named-instance-exports.ts)

**Surfaces:** package root

**Usage**

```ts
parserWithOptions(options: CompatEvaluateOptions): CompatParser
```

**See Also:** [`compile`](compile.md) · [`evaluateWithOptions`](evaluateWithOptions.md)
<!-- END GENERATED -->

Create a parser with an explicit `safe` or `unsafe` policy and its own scope.

## Details

- Returns a `Parser` whose `type` is `'Parser'`; the options policy is kept for that parser only, a compat extension beside the mathjs `parser()` arity.
- An options object that holds `safe` or `unsafe` as an own key sets the policy; every other object leaves the default policy, so `parserWithOptions({})` behaves like `parser()`.
- The parser keeps its scope in a `Map`: `set(name, value)` stores the value and returns it, `get(name)` reads it (or returns `undefined`), and `remove` and `clear` empty entries.
- `set` refuses a name that is not a valid variable name, such as `'a b'`, with `Invalid variable name: 'a b'. Variable names must follow the specified rules.`
- With `{ safe: true }`, evaluating an assignment raises `Security: assignment expressions are disabled. Pass \`{ unsafe: true }\` to opt out.`

## Examples

```ts
const { parserWithOptions } = compat;
const p = parserWithOptions({ safe: true });
p.evaluate('2 + 3'); // => 5
p.type; // => 'Parser'
```

```ts
const { parserWithOptions } = compat;
const q = parserWithOptions({ unsafe: true });
q.set('x', 7); // => 7
q.get('x'); // => 7
q.evaluate('2 * x'); // => 14
```

## See Also

[`evaluateWithOptions`](evaluateWithOptions.md) runs one evaluation under the same policy, and [`compile`](compile.md) compiles an expression once.
