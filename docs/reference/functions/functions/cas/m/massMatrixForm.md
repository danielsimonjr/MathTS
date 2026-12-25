# massMatrixForm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/dae-systems/ode-function.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/dae-systems/ode-function.ts)

**Surfaces:** functions export

**Usage**

```ts
massMatrixForm(equations: string | readonly string[], variables: string | readonly string[], options: DaeOptions = {}): MassMatrixForm
```

**See Also:** [`daeFunction`](../d-1/daeFunction.md) · [`odeFunction`](../n-o/odeFunction.md)
<!-- END GENERATED -->

A semilinear system as M(t, y)*y' = F(t, y).

## Details

- `massMatrixForm(equations, variables, options?)` writes the first-order semilinear system in the mass-matrix form for the option `massMatrix` of `solveODE`; it returns `{ M, F }` as texts, and `odeFunction(M, variables)` and `odeFunction(F, variables)` make the callable forms.
- Throws a RangeError for a derivative above the first, or a system that is not semilinear.

## Examples

### Basic Examples

```ts
massMatrixForm(["x*x' + y' = t", "x' = y^2"], ['x', 'y']).M; // => [['x(t)', '1'], ['1', '0']]
massMatrixForm(["x*x' + y' = t", "x' = y^2"], ['x', 'y']).F; // => ['t', 'y(t)^2']
```

### See Also

`[odeFunction](../n-o/odeFunction.md)`, `[daeFunction](../d-1/daeFunction.md)`, `[reduceDAEToODE](../r/reduceDAEToODE.md)`
