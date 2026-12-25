# nonlinearStateSpaceModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/control-symbolic/nonlinear-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/control-symbolic/nonlinear-models.ts)

**Surfaces:** functions export

**Usage**

```ts
nonlinearStateSpaceModel(equations: NonlinearEquations | ControlModelInput, states?: readonly string[], inputs: readonly string[] = [], options: NonlinearModelOptions = {}): NonlinearStateSpaceModel
```

**See Also:** [`affineStateSpaceModel`](../a-1/affineStateSpaceModel.md) · [`stateSpaceTransform`](../s-1/stateSpaceTransform.md) · [`systemsModelLinearity`](../s-4/systemsModelLinearity.md) · [`systemsModelVectorRelativeOrders`](../s-4/systemsModelVectorRelativeOrders.md)
<!-- END GENERATED -->

A state-space model around a nonlinear system.

## Details

- `nonlinearStateSpaceModel({ f, g }, states, inputs?, options?)` builds the model of the system `x' = f(x, u)`, `y = g(x)`: `f` holds one expression per state and `g` one per output, and the model carries `linearize()` for the linear part at the operating point.
- `options` carries `dt`, `parameters`, `x0` and `u0`; the input names default to `u`.
- It also converts a linear model given alone.

## Examples

### Basic Examples

```ts
nonlinearStateSpaceModel(
  { f: ['w', '-9.81 * sin(q) + u'], g: ['q'] },
  ['q', 'w'],
  ['u']
).linearize().A; // => [[0, 1], [-9.81, 0]]
```

## See Also

[`affineStateSpaceModel`](../a-1/affineStateSpaceModel.md), [`stateSpaceTransform`](../s-1/stateSpaceTransform.md), [`carlemanLinearize`](../c-1/carlemanLinearize.md).
