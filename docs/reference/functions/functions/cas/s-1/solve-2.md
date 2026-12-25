# solve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/solver.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/solver.ts)

**Surfaces:** functions export

**Usage**

```ts
solve(equations: readonly string[], unknowns: string | readonly string[], options?: SolveOptions): SystemSolutionRecord[]
solve(equation: unknown, varName: string, options?: SolveOptions): SolveResult
solve(equation: unknown, varName: string | readonly string[], options?: SolveOptions): SolveResult | SystemSolutionRecord[]
```

**See Also:** [`implicitDiff`](../i-1/implicitDiff.md) · [`solveExact`](solveExact.md) · [`summation`](../s-2/summation.md) · [`symbolicProduct`](../s-3/symbolicProduct.md) · [`toRadicals`](../t-z/toRadicals-2.md)
<!-- END GENERATED -->

Solve an equation numerically or exactly (lowercase name).

## Details

- `solve(equation, variable, options?)` returns the distinct roots: real numbers (sorted) then `Complex` for a polynomial, or exact text roots for equations with closed forms; `options.numeric: true` scans a range for real roots.
- Systems take an equation list and an unknown list, and return one record per solution.
- Repeating solution families throw with a pointer to `solveExact`; a `PolynomialDegreeError` comes for a degree above 1000.

## Examples

### Basic Examples

```ts
solve('x^2 - 1e12', 'x'); // => [-1000000, 1000000]
solve('exp(x) = 2', 'x'); // => ['log(2)']
```

### Scope

```ts
solve('cos(x) - x', 'x', { numeric: true, range: [0, 1] }); // => [0.7390851332151607]
```

### See Also

`[solveExact](solveExact.md)`, `[Solve](Solve.md)`, `[NSolve](../n-o/NSolve.md)`, `[Roots](../r/Roots.md)`
