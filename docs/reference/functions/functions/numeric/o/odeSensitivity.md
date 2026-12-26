# odeSensitivity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/sensitivity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/sensitivity.ts)

**Surfaces:** functions export

**Usage**

```ts
odeSensitivity(fun: (t: number, y: number[], p: number[]) => number[] | number, tSpan: readonly number[], y0: number | readonly number[] | ((p: number[]) => number[] | number), parameters: readonly number[], options?: OdeSensitivityOptions): OdeSensitivityResult
```

<!-- END GENERATED -->

Forward parameter sensitivities of an ODE (MATLAB `odeSensitivity`).

## Details

- `odeSensitivity(fun, tSpan, y0, parameters, options?)` augments the ODE `dy/dt = fun(t, y, p)` with the variational system `dS/dt = dfdy * S + dfdp` from the initial condition `dy0/dp`, integrating both together; a function `y0(p)` propagates start sensitivity too.
- The result pairs the trajectory `y` with the sensitivity array `sensitivity` (one state-by-parameter matrix per output time), evaluated at `options.tEval`; analytic `dfdy`/`dfdp` and the finite-difference step `fdStep` are optional.

## Examples

### Basic Examples

For `y' = p y` from `y(0) = 1`, the sensitivity to `p` grows like `t e^(pt)`:

```ts
const r = odeSensitivity((t, y, p) => [p[0] * y[0]], [0, 1], [1], [2]);
r.sensitivity.at(-1)[0][0]; // => 7.389058131900385
```

## See Also

[`solveIvp`](../s-2/solveIvp.md) runs the bare system, and [`WorkingPrecision`](../t-w/WorkingPrecision.md) of the option set carries the runtime knobs.
