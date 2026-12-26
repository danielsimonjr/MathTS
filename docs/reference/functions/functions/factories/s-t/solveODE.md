# solveODE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
solveODE(f: ForcingFunction, tspan: unknown[], y0: unknown[] | number | BigNumber | Unit, options?: ODEOptions): import("../../inde...
solveODE(f: ForcingFunction, tspan: Matrix, y0: unknown[] | Matrix | number | BigNumber | Un...
solveODE(f: ForcingFunction, tspan: unknown[] | Matrix, y0: Matrix, options?: ODEOptions): ODEMatrixSolution
solveODE(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
solveODE(...args: unknown[]): unknown
```

**See Also:** [`column`](../a-c/column.md) · [`cross`](../a-c/cross.md) · [`csChol`](../a-c/csChol.md) · [`csLu`](../a-c/csLu.md) · [`csSpsolve`](../a-c/csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](../i-l/indexFn.md)
<!-- END GENERATED -->

Solve a first-order ordinary differential equation, or a system, by Runge–Kutta.

## Details

- `solveODE(f, tspan, y0, options?)` integrates `y' = f(t, y)` over the two-entry time span `tspan` from the initial value `y0`; a `y0` that is an array or matrix solves a system, and the solution returns the time points with the state at each of them.
- `options.method` names one of the six adaptive-step variants: `'RK45'` (Dormand–Prince, the default), `'RK23'` (Bogacki–Shampine), and the stiff methods `'Rosenbrock'`, `'RODAS'`, `'BDF'` and `'Radau'` — the stiff four build a finite-difference Jacobian, or take the analytic one that `options.jac` carries.
- Other options: `tol` (default `1e-4`), `minStep`, `maxStep`, `minDelta` (`0.2`), `maxDelta` (`5`) and `maxIter` (default `1e5`); a matrix initial value returns `ODEMatrixSolution` with the components as columns.
- The span carries numbers or units, and a reversal or an unbounded endpoint of the span throws before the integration starts.

## Examples

### Basic Examples

In a caller that reads the returned object directly:

```ts
// const solution = solveODE((t, y) => y, [0, 1], 1);
// solution.t holds the accepted time points, solution.y the states at them.
```

## See Also

[`diff`](../d-h/diff.md) is the discrete difference the step control replaces, and [`linsolve`](../../typed/l-3/linsolve.md) closes the linear systems inside the implicit variants.
