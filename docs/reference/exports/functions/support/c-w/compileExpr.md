# compileExpr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/evaluate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/evaluate.ts)

**Surfaces:** functions export

**Usage**

```ts
compileExpr(exprs: BridgeMatrix, options?: PhysicsEvaluateOptions): BridgeMatrix
compileExpr(exprs: NestedExpressions, options?: PhysicsEvaluateOptions): unknown[]
compileExpr(expr: string, options?: PhysicsEvaluateOptions): CompiledExpressionResult
compileExpr(expr: string | NestedExpressions | BridgeMatrix, options?: PhysicsEvaluateOptions): CompiledExpressionResult | unknown[] | BridgeMatrix
```

**Aliases:** `compile`

**See Also:** [`createInstanceEvaluator`](createInstanceEvaluator.md) · [`evaluate`](evaluate.md) · [`parse`](parse.md) · [`parser`](parser.md) · [`physicsScope`](physicsScope.md) · [`reviver`](reviver.md)
<!-- END GENERATED -->

Compile a math expression once for repeated evaluation.

## Details

- More efficient than `evaluate` when the same expression runs many times with different bindings.
- Returns a `CompiledExpression` with an `evaluate(scope?)` method; a collection of strings compiles each one.

## Examples

### Basic Examples

```ts
compileExpr('x^2 + y').evaluate({ x: 2, y: 1 }); // => 5
```

### Applications

Convert several temperatures from Celsius to Fahrenheit using one compiled formula.

```ts
const fahrenheit = compileExpr('9 * c / 5 + 32');
[0, 20, 100].map((c) => fahrenheit.evaluate({ c })); // => [32, 68, 212]
```

## See Also

[`evaluate`](evaluate.md), [`parse`](parse.md), and [`parser`](parser.md).
