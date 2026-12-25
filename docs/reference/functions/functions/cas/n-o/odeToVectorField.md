# odeToVectorField

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/dae-systems/order-reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/dae-systems/order-reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
odeToVectorField(equations: string | readonly string[], variables?: string | readonly string[], options: DaeOptions = {}): OdeVectorField
```

**See Also:** [`reduceDifferentialOrder`](../r/reduceDifferentialOrder.md)
<!-- END GENERATED -->

A system of first-order equations from an ODE.

## Details

- `odeToVectorField(equations, variables?, options?)` rewrites the equation system as the vector field for the numeric solvers: `{ V, S, variable }`, with `V` the right sides and `S` what each state stands for.
- Throws a RangeError when a function has no derivative in the equations.

## Examples

### Basic Examples

```ts
odeToVectorField("y'' = (1 - y^2)*y' - y").V; // => ['Y[2]', '-Y[1]^2*Y[2] - Y[1] + Y[2]']
odeToVectorField("y'' = (1 - y^2)*y' - y").S; // => ['y(t)', 'diff(y(t), t)']
```

## See Also

[`reduceDifferentialOrder`](../r/reduceDifferentialOrder.md), [`odeFunction`](odeFunction.md), [`reduceDAEToODE`](../r/reduceDAEToODE.md).
