# parser

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/evaluate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/evaluate.ts)

**Surfaces:** functions export

**Usage**

```ts
parser(options?: PhysicsEvaluateOptions): ParserScopeInstance
```

**See Also:** [`compileExpr`](compileExpr.md) · [`createInstanceEvaluator`](createInstanceEvaluator.md) · [`evaluate`](evaluate.md) · [`parse`](parse.md) · [`physicsScope`](physicsScope.md) · [`reviver`](reviver.md)
<!-- END GENERATED -->

A stateful parser with a retained scope: variables persist across `evaluate` calls.

## Details

- Sandboxed by default: assignment and function definitions throw a `Security:` error; manage state with `set`/`get`.
- `{ definitions: true }` allows assignment while staying sandboxed; `{ unsafe: true }` has no sandbox.

## Examples

### Basic Examples

```ts
const p = parser();
p.set('x', 3);
p.evaluate('x^2'); // => 9
```

## See Also

[`evaluate`](evaluate.md), [`parse`](parse.md), and [`compileExpr`](compileExpr.md).
