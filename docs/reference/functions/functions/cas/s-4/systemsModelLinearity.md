# systemsModelLinearity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/control-symbolic/nonlinear-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/control-symbolic/nonlinear-models.ts)

**Surfaces:** functions export

**Usage**

```ts
systemsModelLinearity(sys: ControlModelInput | DelayStateSpaceModel | DescriptorStateSpaceModel): ModelLinearity
```

**See Also:** [`affineStateSpaceModel`](../a-1/affineStateSpaceModel.md) · [`nonlinearStateSpaceModel`](../n-o/nonlinearStateSpaceModel.md) · [`stateSpaceTransform`](../s-1/stateSpaceTransform.md) · [`systemsModelVectorRelativeOrders`](systemsModelVectorRelativeOrders.md)
<!-- END GENERATED -->

The linearity class of a model.

## Details

- `systemsModelLinearity(sys)` reports the class of the system model, such as `'inputAffine'` for a model that is affine in its inputs.

## Examples

### Basic Examples

```ts
systemsModelLinearity(
  nonlinearStateSpaceModel({ f: ['w', '-9.81 * sin(q) + u'], g: ['q'] }, ['q', 'w'], ['u'])
); // => 'inputAffine'
```

### See Also

`[nonlinearStateSpaceModel](../n-o/nonlinearStateSpaceModel.md)`, `[systemsModelVectorRelativeOrders](systemsModelVectorRelativeOrders.md)`, `[affineStateSpaceModel](../a-1/affineStateSpaceModel.md)`
