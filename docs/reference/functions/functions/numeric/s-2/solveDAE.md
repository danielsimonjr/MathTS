# solveDAE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode/solveDAE.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode/solveDAE.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
solveDAE(f: DAEDifferential, g: DAEConstraint, tspan: [number, number] | number[], y0: number | number[], z0?: number | number[], options: SolveDAEOptions = {}): DAESolution
```

<!-- END GENERATED -->

Semi-explicit index-1 DAE solver.

## Details

- `solveDAE(f, g, tspan, y0, z0, options?)` integrates the split system `y' = f(t, y, z)`, `0 = g(t, y, z)` — algebraic variables `z` with a nonsingular Jacobian in `g_z` — by projecting onto the ODE manifold each step; a consistent `(y0, z0)` is required or the initializer throws.
- Trapezoidal and BDF-style projections back the integrator; unit-bearing states ride through.

## Examples

### Basic Examples

The RC circuit, `V' = i`, `i - (1 - V) = 0`:

```ts
const sol = solveDAE(
  (t, y, z) => [z[0]],
  (t, y, z) => [z[0] - (1 - y[0])],
  [0, 3],
  0,
  1
);
sol.y.at(-1); // => 0.9502172793471466
```

## See Also

[`ode15i`](../o/ode15i.md) solves the fully implicit form, and [`decic`](../d/decic.md) makes implicit starts consistent.
