# gaussLegendre4

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode/gauss-legendre4.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode/gauss-legendre4.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gaussLegendre4(f: (t: number, y: readonly number[]) => readonly number[], y0: readonly number[], tspan: readonly [number, number], options?: GaussLegendre4Options): GaussLegendre4Solution
```

<!-- END GENERATED -->

Implicit 2-stage Gauss-Legendre integrator of an ODE system.

## Details

- `gaussLegendre4(f, y0, tspan, options?)` integrates `y' = f(t, y)` with the implicit, A-stable 4th-order Gauss-Legendre method, solving each step's nonlinear stage system by Picard iteration.
- The default splits the span into 100 equal steps; `options.steps` or `options.h` control the step sizes, and the result `{ t, y, iterations }` reports the Picard iteration counts per completed step.
- The method is symmetric and symplectic-ish on oscillators, fitting stiff-but-smooth systems where explicit methods lose stability.

## Examples

### Basic Examples

Integrate `y' = y` to unit time:

```ts
const r = gaussLegendre4((t, y) => y, [1], [0, 1]);
r.t.at(-1); // => 1
r.y.at(-1)[0]; // => 2.718281828421293
```

## See Also

[`Stiffb`](../s-1/Stiffb.md) and [`Stiffr`](../s-1/Stiffr.md) treat stiff systems explicitly, and [`ode78`](../o/ode78.md) runs the explicit high-order form.
