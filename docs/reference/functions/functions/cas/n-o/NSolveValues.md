# NSolveValues

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-solve/parametric-system-solve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-solve/parametric-system-solve.ts)

**Surfaces:** functions export

**Usage**

```ts
NSolveValues(eqOrSystem: string | readonly string[], vars: string, options?: SymbolicSolveOptions): Array<number | Complex>
NSolveValues(eqOrSystem: string | readonly string[], vars: readonly string[], options?: SymbolicSolveOptions): Array<Array<number | Complex>>
NSolveValues(eqOrSystem: string | readonly string[], vars: string | readonly string[], options?: SymbolicSolveOptions): Array<number | Complex> | Array<Array<number | Complex>>
```

**See Also:** [`FindInstance`](../f-1/FindInstance.md) · [`Solve`](../s-1/Solve.md) · [`SolveValues`](../s-1/SolveValues.md)
<!-- END GENERATED -->

The solution values of an equation or a polynomial system.

## Details

- `NSolveValues(equations, variables, options?)` returns one list of values per solution, in the order of the unknowns; the rules follow `NSolve`.

## Examples

### Basic Examples

```ts
NSolveValues('x^2 = 2', 'x').length; // => 2
```

## See Also

[`NSolve`](NSolve.md), [`FindInstance`](../f-1/FindInstance.md), [`SolveValues`](../s-1/SolveValues.md).
