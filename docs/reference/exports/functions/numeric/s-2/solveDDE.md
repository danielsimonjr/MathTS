# solveDDE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode/solveDDE.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode/solveDDE.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
solveDDE(f: DDEForcing, tspan: [number, number] | number[], history: DDEHistory, delays: number[], options: SolveDDEOptions = {}): DDESolution
```

<!-- END GENERATED -->

Retarded delay differential equation solver (method of steps).

## Details

- `solveDDE(ddfun, tspan, lag, history, options?)` integrates `y'(t) = ddfun(t, y, delayed)` — one constant lag or several — by the method of steps over `tspan = [t0, T]`; the history function covers `t <= t0` and the delayed state arrives as `yInterp(t - lag)`.
- The result `{ t, y, yInterp }` carries the dense evaluator `yInterp(t)` over the whole span.

## Examples

### Basic Examples

The machine-shop equation, whose exact segments the steps reproduce:

```ts
const sol = solveDDE((t, y, yd) => [-yd[0][0]], [0, 3], 1, [1]);
sol.yInterp(2.5); // => -0.3958333333333332
```

## See Also

[`ddesd`](../d/ddesd.md) handles state-dependent delays, and [`ddensd`](../d/ddensd.md) the neutral ones.
