# Stiffr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode/mathcad-ode.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode/mathcad-ode.ts)

**Surfaces:** functions export

**Usage**

```ts
Stiffr(y0: number | ScientificVector, x1: number, x2: number, npoints: number, D: (x: number, y: number[]) => number[] | number, J?: ((x: number, y: number[]) => number[][]) | MathcadStiffOptions, options?: MathcadStiffOptions): MathcadODESolu...
Stiffr(f: ForcingFunction | ((t: number, y: number[]) => number[] | number), tspan: [number, number], y0: number | number[], options?: MathcadStiffOptions): MathcadODESolution
Stiffr(...args: unknown[]): MathcadODESolution
```

**See Also:** [`Stiffb`](Stiffb.md) · [`sbval`](sbval.md) · [`statespace`](../s-3/statespace.md)
<!-- END GENERATED -->

Stiff Rosenbrock integrator (Mathcad `Stiffr`).

## Details

- `Stiffr(y0, x1, x2, npoints, D, J?, options?)` integrates stiff systems with the Rosenbrok semi-implicit scheme over `npoints + 1` uniform points as `{ t, y, matrix }`; the MathTS form `Stiffr(f, tspan, y0, options?)` runs adaptively.
- The Jacobian argument steers the implicit part; approximating it costs extra residual evaluations.

## Examples

### Basic Examples

```ts
Stiffr([-0.5], 0, 1, 4, (t, y) => [-1000 * y[0]]).t; // => [0, 0.25, 0.5, 0.75, 1]
```

## See Also

[`Stiffb`](Stiffb.md) is the Bulirsch-Stoer variant, and [`AdamsBDF`](../a/AdamsBDF.md) switches methods by stiffness.
