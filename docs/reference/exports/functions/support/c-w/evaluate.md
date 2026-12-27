# evaluate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/evaluate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/evaluate.ts)

**Surfaces:** functions export

**Usage**

```ts
evaluate(expr: string, scope?: Record<string, unknown> | Scope, options?: PhysicsEvaluateOptions): number
evaluate(exprs: string[], scope?: Record<string, unknown> | Scope, options?: PhysicsEvaluateOptions): number[]
evaluate(exprs: NestedExpressions, scope?: Record<string, unknown> | Scope, options?: PhysicsEvaluateOptions): unknown[]
evaluate(exprs: BridgeMatrix, scope?: Record<string, unknown> | Scope, options?: PhysicsEvaluateOptions): BridgeMatrix
evaluate(exprOrExprs: string | NestedExpressions | BridgeMatrix, scope?: Record<string, unknown> | Scope, options?: PhysicsEvaluateOptions): number | unknown[] | BridgeMatrix
```

**See Also:** [`compileExpr`](compileExpr.md) · [`createInstanceEvaluator`](createInstanceEvaluator.md) · [`parse`](parse.md) · [`parser`](parser.md) · [`physicsScope`](physicsScope.md) · [`reviver`](reviver.md)
<!-- END GENERATED -->

Evaluate a math expression string against the full activated math scope.

## Details

- `scope` supplies variable bindings; `options` may set `physics`, `charge`, `definitions`, `unsafe`, or `digits`.
- In the default scope a short symbol that names a unit reads as that unit (`G` is gauss, `h` is hour); use `{ physics: true }` to bind CODATA constants.

## Examples

### Basic Examples

```ts
evaluate('2 + 3'); // => 5
evaluate('x^2 + 1', { x: 3 }); // => 10
```

### Scope

```ts
evaluate('e0', undefined, { physics: true, charge: 'scalar' }); // => 1.602176634e-19
```

## See Also

[`compileExpr`](compileExpr.md), [`parse`](parse.md), and [`parser`](parser.md).
