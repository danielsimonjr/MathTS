# findindex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
findindex(array: OptimizationExpression | OptimizationConstraint, ...indices: ArrayIndex[]): number | number[] | (number | number[])[]
```

**See Also:** [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) · [`findiis`](findiis.md) · [`infeasibility`](../i/infeasibility.md) · [`issatisfied`](../i/issatisfied.md) · [`optimvalues`](../o/optimvalues.md) · [`prob2struct`](../p/prob2struct.md) · [`solveOptimProblem`](../s-2/solveOptimProblem.md) · [`solvers`](../s-2/solvers.md)
<!-- END GENERATED -->

Zero-based position of named indices (MATLAB `findindex`).

## Details

- `findindex(array, i1, i2, ...)` maps each dimension's selector — a name, a position, a list of either, or `':'` — to its zero-based position, or the list of positions, in the variable, expression or constraint `array`.
- Multiple dimensions return one entry per dimension in order; an unknown name throws a `RangeError`.

## Examples

### Basic Examples

A two-dimensional variable:

```ts
findindex(optimvar('x', ['north', 'south'], 3), 'south', 2); // => [1, 2]
```

### Properties and Relations

A one-dimensional variable resolves to one position:

```ts
findindex(optimvar('x', ['north', 'south']), 'south'); // => 1
```

## See Also

[`optimvar`](../o/optimvar.md) declares the named dimensions, and [`evaluateOptimExpr`](../e/evaluateOptimExpr.md) evaluates the result at such points.
