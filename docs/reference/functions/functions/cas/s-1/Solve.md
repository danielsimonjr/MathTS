# Solve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-solve/parametric-system-solve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-solve/parametric-system-solve.ts)

**Surfaces:** functions export

**Usage**

```ts
Solve(eqOrSystem: string | readonly string[], vars: string | readonly string[], options?: SymbolicSolveOptions): Array<Record<string, SolveValue>>
```

**See Also:** [`FindInstance`](../f-1/FindInstance.md) · [`NSolveValues`](../n-o/NSolveValues.md) · [`SolveValues`](SolveValues.md)
<!-- END GENERATED -->

Exact solutions of equations and polynomial systems.

## Details

- `Solve(equations, variables)` returns one record of exact values per solution; other symbols are parameters.
- The single-equation path solves polynomials of any degree through their radical or `Root` forms, and equations that reduce to elementary forms (such as `exp(x) = 2`); the system path decides polynomial systems through a Gröbner basis. For a polynomial in one unknown, the distinct real roots come first, then the complex ones.
- Repeating solution families throw with a hint to `solveExact`.

## Examples

### Basic Examples

```ts
Solve('x^2 = 4', 'x'); // => [{ x: -2 }, { x: 2 }]
Solve(['x + y = 3', 'x - y = 1'], ['x', 'y']); // => [{ x: 2, y: 1 }]
```

## See Also

[`solve`](solve-2.md), [`solveExact`](solveExact.md), [`SolveValues`](SolveValues.md), [`NSolve`](../n-o/NSolve.md), [`Roots`](../r/Roots.md).
