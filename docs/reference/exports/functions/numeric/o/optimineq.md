# optimineq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-expression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-expression.ts)

**Surfaces:** functions export

**Usage**

```ts
optimineq(...dims: DimensionInput[]): OptimizationInequality
```

**See Also:** [`fcn2optimexpr`](../f-1/fcn2optimexpr.md) · [`optimconstr`](optimconstr.md) · [`optimeq`](optimeq.md) · [`optimexpr`](optimexpr.md) · [`optimvar`](optimvar.md)
<!-- END GENERATED -->

Constraint array placeholder for loop-shaped models (MATLAB `optimineq`).

## Details

- `optimineq(...dims)` pre-declares an N-D constraint (equality constraints for `optimeq`, inequalities for `optimineq`, the generic `optimconstr`) whose slots fill later from expressions; the MATLAB idiom for models whose constraint count is known before the terms.
- Filled or not, the array combines into problems like any other constraint.

## Examples

### Basic Examples

A two-slot constraint array:

```ts
optimineq(2).size; // => [2]
```

## See Also

[`optimvar`](optimvar.md) builds the variables the constraints compare, and [`optimproblem`](optimproblem.md) collects the array into a program.
