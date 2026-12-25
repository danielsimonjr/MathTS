# affineStateSpaceModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/control-symbolic/nonlinear-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/control-symbolic/nonlinear-models.ts)

**Surfaces:** functions export

**Usage**

```ts
affineStateSpaceModel(equations: AffineEquations | ControlModelInput, states?: readonly string[], options: NonlinearModelOptions & { inputs?: readonly string[] } = {}): AffineStateSpaceModel
```

**See Also:** [`nonlinearStateSpaceModel`](../n-o/nonlinearStateSpaceModel.md) · [`stateSpaceTransform`](../s-1/stateSpaceTransform.md) · [`systemsModelLinearity`](../s-4/systemsModelLinearity.md) · [`systemsModelVectorRelativeOrders`](../s-4/systemsModelVectorRelativeOrders.md)
<!-- END GENERATED -->

The affine state-space model of an affine or polynomial system.

## Details

- `affineStateSpaceModel(equations, vars)` builds the model `{ A, B, C, D }` and the affine part of a system `x' = a(x) + b*u`, `y = c(x) + d*u` given through the record `{ a, b, c, d }`, with the state names in `vars`.
- The model feeds the linearization helpers (`carlemanLinearize`, `feedbackLinearize`, `asymptoticOutputTracker`).

## Examples

### Basic Examples

```ts
carlemanLinearize(affineStateSpaceModel({ a: ['-x + x^2'], b: [['1']], c: ['x'] }, ['x']), 2).A; // => [[-1, 1], [0, -2]]
```

### See Also

`nonlinearStateSpaceModel`, `carlemanLinearize`, `odeToVectorField`

### See Also`[nonlinearStateSpaceModel](../n-o/nonlinearStateSpaceModel.md)`, `[carlemanLinearize](../c-1/carlemanLinearize.md)`, `[odeToVectorField](../n-o/odeToVectorField.md)`
