# optimexpr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-expression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-expression.ts)

**Surfaces:** functions export

**Usage**

```ts
optimexpr(...dims: DimensionInput[]): OptimizationExpressionArray
```

**See Also:** [`fcn2optimexpr`](../f-1/fcn2optimexpr.md) · [`optimconstr`](optimconstr.md) · [`optimeq`](optimeq.md) · [`optimineq`](optimineq.md) · [`optimvar`](optimvar.md)
<!-- END GENERATED -->

Array-shaped optimization expression (MATLAB `optimexpr`).

## Details

- `optimexpr(...dims)` pre-declares an N-D expression array whose slots fill later, so a loop body can assign `expr[i] = ...` once per cell — the MATLAB idiom when the shape is known before the terms.
- The result behaves like any optimization expression thereafter, combining and evaluating the same way.

## Examples

### Basic Examples

A two-slot expression array:

```ts
optimexpr(2).size; // => [2]
```

## See Also

[`optimvar`](optimvar.md) declares variables rather than expressions, and [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) evaluates finished trees.
