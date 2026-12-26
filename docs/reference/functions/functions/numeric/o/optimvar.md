# optimvar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-expression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-expression.ts)

**Surfaces:** functions export

**Usage**

```ts
optimvar(name: string, ...args: (DimensionInput | OptimvarOptions)[]): OptimizationVariable
```

**See Also:** [`fcn2optimexpr`](../f-1/fcn2optimexpr.md) · [`optimconstr`](optimconstr.md) · [`optimeq`](optimeq.md) · [`optimexpr`](optimexpr.md) · [`optimineq`](optimineq.md)
<!-- END GENERATED -->

Optimization variable (MATLAB `optimvar`).

## Details

- `optimvar(name, size?, type?)` declares a scalar, vector, matrix or N-D decision variable with the given name, size, numeric type (`'continuous'` or `'integer'`) and optional per-element bounds and index names.
- The cells combine through `plus`, `minus`, `power`, `eq`, `le`, `ge` into the expressions and constraints the problems consume; a duplicate name in one model throws.

## Examples

### Basic Examples

A scalar and a vector variable:

```ts
optimvar('x').name; // => 'x'
optimvar('y', 2).size; // => [2]
```

## See Also

[`optimproblem`](optimproblem.md) assembles expressions into programs, [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) evaluates them, and [`eqnproblem`](../e/eqnproblem.md) builds systems.
