# odesolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/solve-ivp.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/solve-ivp.ts)

**Surfaces:** functions export

**Usage**

```ts
odesolve(fun: (t: number, y: number) => number, tSpan: readonly number[], y0: number, options?: SolveIvpOptions): OdesolveCallable
odesolve(fun: (t: number, y: number[]) => number[] | number, tSpan: readonly number[], y0: readonly number[], options?: SolveIvpOptions): OdesolveCallable
odesolve(fun: (t: Unit, y: Unit) => Unit, tSpan: readonly Unit[], y0: Unit, options?: SolveIvpOptions): OdesolveCallable
odesolve(fun: (t: Unit, y: Unit[]) => Unit[], tSpan: readonly Unit[], y0: readonly Unit[], options?: SolveIvpOptions): OdesolveCallable
odesolve(fun: OdesolveFun, tSpan: readonly unknown[], y0: unknown, options?: SolveIvpOptions): OdesolveCallable
odesolve(fun: OdesolveFun, tSpan: readonly unknown[], y0: unknown, options: SolveIvpOptions = {}): OdesolveCallable
```

**See Also:** [`odextend`](odextend.md) · [`solveIvp`](../s-2/solveIvp.md)
<!-- END GENERATED -->

Mathcad-style ODE solver returning a callable solution.

## Details

- `odesolve(fun, tSpan, y0, options?)` integrates the ODE over the interval and returns a callable `y(t)` interpolating the whole solution, backed by LSODA's automatic stiffness switching by default; `options.method` selects any of the family's solvers.
- Plain numbers and unit-bearing states both run; the callable carries `.sol`, `.t`, `.y` and a first-derivative evaluator `.evalDerivative(t)`.

## Examples

### Basic Examples

Evaluate the solution anywhere on the interval:

```ts
odesolve((t, y) => y, [0, 1], [1])(0.5); // => [1.648720459653774]
```

## See Also

[`deval`](../d/deval.md) evaluates the result objects in the same way, and [`solveIvp`](../s-2/solveIvp.md) returns the discrete form.
