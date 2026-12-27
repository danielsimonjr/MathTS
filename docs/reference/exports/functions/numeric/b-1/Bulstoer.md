# Bulstoer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/high-order-rk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/high-order-rk.ts)

**Surfaces:** functions export

**Usage**

```ts
Bulstoer(y0: number | readonly number[], t0: number, t1: number, npoints: number, D: OdeRhs, options: { rtol?: number; atol?: number | number[]; tol?: number; maxIter?: number } = {}): MathcadOdeResult
```

**See Also:** [`ode78`](../o/ode78.md) · [`ode89`](../o/ode89.md) · [`rkfixed`](../r-1/rkfixed.md)
<!-- END GENERATED -->

Mathcad-compatible Bulirsch-Stoer ODE integrator.

## Details

- `Bulstoer(y0, t0, t1, npoints, D)` integrates `dy/dt = D(t, y)` from `t0` to `t1` and returns the Mathcad result `{ t, y, table, sol }` sampled on `npoints + 1` equally spaced points, the same shape as [`Adams`](../a/Adams.md).
- The engine is Gragg's modified midpoint method with Aitken-Neville polynomial extrapolation, the Bulirsch-Stoer scheme, evaluated with its own tolerance defaults.
- A scalar `y0` gives a flat `y` array; `npoints` must be a positive integer and counts intervals, so `npoints = n` gives `n + 1` samples.

## Examples

### Basic Examples

```ts
const r = Bulstoer(1, 0, 1, 4, (t, y) => y);
r.t; // => [0, 0.25, 0.5, 0.75, 1]
r.table[2]; // => [0.5, 1.6487205977185542]
```

## See Also

[`Adams`](../a/Adams.md) and [`AdamsBDF`](../a/AdamsBDF.md) are the multistep Mathcad solvers with the same result shape, and [`rkfixed`](../r-1/rkfixed.md) is the fixed-step Runge-Kutta form.
