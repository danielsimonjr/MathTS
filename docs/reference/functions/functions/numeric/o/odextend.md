# odextend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/solve-ivp.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/solve-ivp.ts)

**Surfaces:** functions export

**Usage**

```ts
odextend(sol: SolveIvpResult, odefun: OdeRhs, tfinal: number, initval?: number | readonly number[], options: SolveIvpOptions = {}): SolveIvpResult
```

**See Also:** [`odesolve`](odesolve.md) · [`solveIvp`](../s-2/solveIvp.md)
<!-- END GENERATED -->

Extend an ODE solution to a later time (MATLAB `odextend`).

## Details

- `odextend(sol, odefun, tfinal, initval?, options?)` restarts from the last point of the solution `sol`, integrates to `tfinal` in the same direction, and concatenates time, states and dense-output segments into one `SolveIvpResult`; an `initval` overrides the restart state.
- The `options` default to the previous method with dense output on; a `tfinal` inside the old range throws.

## Examples

### Basic Examples

Extend the exponential from 1 to 2, which doubles the state:

```ts
const r = solveIvp((t, y) => y, [0, 1], [1], { denseOutput: true });
odextend(r, (t, y) => y, 2).y.at(-1)[0]; // => 7.389301679954718
```

## See Also

[`solveIvp`](../s-2/solveIvp.md) produces the solution this extends, and [`deval`](../d/deval.md) reads the extended interpolant.
