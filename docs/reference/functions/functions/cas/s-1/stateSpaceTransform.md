# stateSpaceTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/control-symbolic/nonlinear-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/control-symbolic/nonlinear-models.ts)

**Surfaces:** functions export

**Usage**

```ts
stateSpaceTransform(sys: ControlModelInput, transform: ControlMatrixInput | { P: ControlMatrixInput; Q: ControlMatrixInput } | NonlinearTransformation): StateSpaceModel | DescriptorStateSpaceModel | NonlinearStateSpaceModel
```

**See Also:** [`affineStateSpaceModel`](../a-1/affineStateSpaceModel.md) · [`nonlinearStateSpaceModel`](../n-o/nonlinearStateSpaceModel.md) · [`systemsModelLinearity`](../s-4/systemsModelLinearity.md) · [`systemsModelVectorRelativeOrders`](../s-4/systemsModelVectorRelativeOrders.md)
<!-- END GENERATED -->

A model in new state coordinates.

## Details

- `stateSpaceTransform(sys, transform)` rewrites the model with the given state transformation; the transform can be a 2D numeric array or Matrix for a linear change of coordinates, or the equations of the new coordinates for an affine one.

## Examples

### Basic Examples

```ts
const model = ss(
  [
    [0, 1],
    [-2, -3],
  ],
  [[0], [1]],
  [[1, 0]],
  [[0]]
);
const transformed = stateSpaceTransform(model, [
  [1, 1],
  [-1, -2],
]);
transformed.A; // => [[-1,0],[0,-2]]
transformed.B; // => [[1],[-1]]
```

`stateSpaceTransform(ss([[0, 1], [-2, -3]], [[0], [1]], [[1, 0]], [[0]]), [[1, 1], [-1, -2]])` gives a model whose `A` is `diag(-1, -2)`: it composes with the model builders (`ss`, `affineStateSpaceModel`, `nonlinearStateSpaceModel`).

## See Also

[`nonlinearStateSpaceModel`](../n-o/nonlinearStateSpaceModel.md), [`carlemanLinearize`](../c-1/carlemanLinearize.md), [`reduceDifferentialOrder`](../r/reduceDifferentialOrder.md)
