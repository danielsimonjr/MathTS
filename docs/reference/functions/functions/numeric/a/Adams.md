# Adams

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/adams.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/adams.ts)

**Surfaces:** functions export

**Usage**

```ts
Adams(y0: number | readonly number[], t0: number, t1: number, npoints: number, D: OdeRhs, options: { rtol?: number; atol?: number | number[]; tol?: number; maxIter?: number } = {}): MathcadOdeResult
```

**See Also:** [`ode113`](../o/ode113.md)
<!-- END GENERATED -->

Variable-order Adams-Bashforth-Moulton ODE solver (Mathcad `Adams`).

## Details

- `Adams(y0, t0, t1, npoints, D)` integrates `dy/dt = D(t, y)` from `t0` to `t1` and samples the solution on `npoints + 1` equally spaced points.
- The engine is the Shampine and Gordon variable-step, variable-order (1-12) Adams-Bashforth predictor with an Adams-Moulton corrector (PECE), the algorithm of MATLAB `ode113`.
- The result is `{ t, y, table, sol }`: `table[i]` holds `[t[i], ...y[i]]`, and `sol` is a dense-output interpolant of the run.
- A scalar `y0` gives a flat `y` array of scalars; a vector `y0` gives one state row per `t` sample.
- `options.rtol` (default `1e-7`), `options.atol` (default `1e-10`, a scalar or per-component array), `options.tol` (sets both) and `options.maxIter` (step limit) tune the run. `D` must be `(t, y) => dy/dt`, and `npoints` must be a positive integer.

## Examples

### Basic Examples

```ts
const r = Adams(1, 0, 1, 4, (t, y) => y);
r.t; // => [0, 0.25, 0.5, 0.75, 1]
r.y[4]; // => 2.718281999594805
```

The `table` pairs each sample time with the state, and `sol` interpolates any time in the interval:

```ts
const r = Adams(1, 0, 1, 4, (t, y) => y);
r.table[2]; // => [0.5, 1.6487211740336]
r.sol.eval(0.5); // => [1.6487211740336]
```

### Possible Issues

`npoints` counts intervals, not samples: `npoints = 2` gives 3 samples.

```ts
Adams(1, 0, 1, 2, (t, y) => y).y; // => [1, 1.6487211740336, 2.718281999594805]
```

## See Also

[`AdamsBDF`](AdamsBDF.md) is the stiff (BDF) counterpart with the same argument order, and [`ode113`](../o/ode113.md) is the same Shampine and Gordon engine with the SciPy-style argument order.
