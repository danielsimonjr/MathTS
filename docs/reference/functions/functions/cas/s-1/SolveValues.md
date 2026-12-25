# SolveValues

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-solve/parametric-system-solve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-solve/parametric-system-solve.ts)

**Surfaces:** functions export

**Usage**

```ts
SolveValues(eqOrSystem: string | readonly string[], vars: string, options?: SymbolicSolveOptions): SolveValue[]
SolveValues(eqOrSystem: string | readonly string[], vars: readonly string[], options?: SymbolicSolveOptions): SolveValue[][]
SolveValues(eqOrSystem: string | readonly string[], vars: string | readonly string[], options?: SymbolicSolveOptions): SolveValue[] | SolveValue[][]
```

**See Also:** [`FindInstance`](../f-1/FindInstance.md) · [`NSolveValues`](../n-o/NSolveValues.md) · [`Solve`](Solve.md)
<!-- END GENERATED -->

The solution values of equations.

## Details

- `SolveValues(equations, variables)` returns the solutions as lists of values in the order of the unknowns, one list per solution; the rules follow `Solve`.

## Examples

### Basic Examples

```ts
SolveValues('x^2 = 4', 'x'); // => [-2, 2]
```

## See Also

[`Solve`](Solve.md), [`NSolveValues`](../n-o/NSolveValues.md), [`FindInstance`](../f-1/FindInstance.md).
