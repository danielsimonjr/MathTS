# Stiffb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode/mathcad-ode.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode/mathcad-ode.ts)

**Surfaces:** functions export

**Usage**

```ts
Stiffb(y0: number | ScientificVector, x1: number, x2: number, npoints: number, D: (x: number, y: number[]) => number[] | number, J?: ((x: number, y: number[]) => number[][]) | MathcadStiffOptions, options?: MathcadStiffOptions): MathcadODESolu...
Stiffb(f: ForcingFunction | ((t: number, y: number[]) => number[] | number), tspan: [number, number], y0: number | number[], options?: MathcadStiffOptions): MathcadODESolution
Stiffb(...args: unknown[]): MathcadODESolution
```

**See Also:** [`Stiffr`](Stiffr.md) · [`sbval`](sbval.md) · [`statespace`](../s-3/statespace.md)
<!-- END GENERATED -->

Stiff Bulirsch-Stoer semi-implicit integrator (Mathcad `Stiffb`).

## Details

- `Stiffb(y0, x1, x2, npoints, D, J?, options?)` integrates stiff systems with the semi-implicit Bulirsch-Stoer scheme, sampling `npoints + 1` uniform points as `{ t, y, matrix }`; the MathTS form `Stiffb(f, tspan, y0, options?)` runs adaptively instead.
- An analytic Jacobian rides on `J`; the method treats the stiff directions implicitly through it.

## Examples

### Basic Examples

A very stiff decay holds near zero past the transient:

```ts
Stiffb([-0.5], 0, 1, 4, (t, y) => [-1000 * y[0]]).t; // => [0, 0.25, 0.5, 0.75, 1]
Stiffb([-0.5], 0, 1, 4, (t, y) => [-1000 * y[0]]).y[1].length; // => 1
```

## See Also

[`Stiffr`](Stiffr.md) runs the Rosenbrock variant, and [`AdamsBDF`](../a/AdamsBDF.md) switches automatically.
